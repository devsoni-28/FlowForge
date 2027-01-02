const dns = require('node:dns')
const net = require('node:net')
const ipaddr = require('ipaddr.js')
const { Agent } = require('undici')
const { fetch } = require('undici')

// Check whether an IP address is publicly routable
const isPublicIp = (address) => {
  if (!net.isIP(address)) {
    return false
  }

  try {
    const parsedAddress = ipaddr.process(address)

    return parsedAddress.range() === 'unicast'
  } catch {
    return false
  }
}

// Resolve DNS and reject unsafe destinations
const safeLookup = (hostname, options, callback) => {
  dns.lookup(
    hostname,
    {
      all: true,
      verbatim: true
    },
    (error, addresses) => {
      if (error) {
        return callback(error)
      }

      if (
        addresses.length === 0 ||
        addresses.some(({ address }) => !isPublicIp(address))
      ) {
        return callback(
          new Error('Requests to private or restricted IP addresses are blocked.')
        )
      }

      if (options.all) {
        return callback(null, addresses)
      }

      return callback(
        null,
        addresses[0].address,
        addresses[0].family
      )
    }
  )
}

// Validate outbound request URLs
const validateRequestUrl = (value) => {
  let url

  try {
    url = new URL(value)
  } catch {
    throw new Error('Invalid request URL.')
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS URLs are allowed.')
  }

  if (url.username || url.password) {
    throw new Error('URLs containing credentials are not allowed.')
  }

  if (url.port && !['80', '443'].includes(url.port)) {
    throw new Error('Only ports 80 and 443 are allowed.')
  }

  const hostname = url.hostname.toLowerCase()

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.test') ||
    !hostname.includes('.')
  ) {
    throw new Error('Requests to local or internal hostnames are blocked.')
  }

  if (net.isIP(hostname) && !isPublicIp(hostname)) {
    throw new Error('Requests to private or restricted IP addresses are blocked.')
  }

  return url
}

// Create an HTTP dispatcher with protected DNS resolution
const createSafeDispatcher = () => {
  return new Agent({
    connect: {
      lookup: safeLookup
    }
  })
}

// Read response with a maximum size limit
const readResponseWithLimit = async (response, maxSize = 1024 * 1024) => {
  const contentLength = Number(
    response.headers.get('content-length')
  )

  if (
    Number.isFinite(contentLength) &&
    contentLength > maxSize
  ) {
    throw new Error('API response exceeds the 1 MB size limit.')
  }

  if (!response.body) {
    return ''
  }

  const reader = response.body.getReader()

  const chunks = []
  let totalSize = 0

  try {
    while (true) {
      const { done, value } = await reader.read()

      if (done) break

      totalSize += value.byteLength

      if (totalSize > maxSize) {
        await reader.cancel()
        throw new Error('API response exceeds the 1 MB size limit.')
      }

      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }

  const buffer = Buffer.concat(chunks)

  return buffer.toString('utf8')
}

// Execute an HTTP Request node
const executeHttpRequest = async (config) => {
  const url = validateRequestUrl(config.url)

  // Add query parameters
  const requestUrl = new URL(url)

  for (const param of config.queryParams || []) {
    requestUrl.searchParams.append(param.key, param.value)
  }

  const headers = {}

  for (const header of config.headers || []) {
    headers[header.key] = header.value
  }

  const options = {
    method: config.method,
    headers,
    dispatcher: createSafeDispatcher(),
    redirect: 'manual',
    signal: AbortSignal.timeout(config.timeout || 15000)
  }

  // Add JSON body for applicable methods
if (['POST', 'PUT', 'PATCH'].includes(config.method)) {
  let requestBody = config.body || {}

  if (typeof requestBody === 'string') {
    try {
      requestBody = JSON.parse(requestBody)
    } catch {
      throw new Error('HTTP request body must contain valid JSON.')
    }
  }

  options.body = JSON.stringify(requestBody)

  if (!headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json'
  }
}

  try {
    const response = await fetch(requestUrl, options)

    // Reject redirects rather than following an unvalidated destination
    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel()

      throw new Error('HTTP redirects are not allowed.')
    }

    const responseText = await readResponseWithLimit(response)

    let responseData = responseText

    if (response.headers.get('content-type')?.includes('application/json')) {
      try {
        responseData = JSON.parse(responseText)
      } catch {
        throw new Error('API returned invalid JSON.')
      }
    }

    return {
      status: response.status,
      headers: Object.fromEntries(response.headers.entries()),
      data: responseData
    }
  } finally {
    await options.dispatcher.close()
  }
}

module.exports = {
  isPublicIp,
  safeLookup,
  validateRequestUrl,
  createSafeDispatcher,
  readResponseWithLimit,
  executeHttpRequest
}