// CloudFront Function (cloudfront-js-2.0), runs on every viewer request:
//   www.caesarjr.com/x  -> 301 https://caesarjr.com/x
//   /projects           -> 301 /projects/  (one canonical URL per page)
//   /projects/          -> /projects/index.html  (S3 has no directory indexes)
// Unit-tested in e2e/edge-function.spec.ts.

function queryString (querystring) {
  // reduce + concat rather than flatMap: the CloudFront runtime implements only
  // part of modern JavaScript
  const pairs = Object.keys(querystring).reduce((all, key) => {
    const entry = querystring[key]
    const values = entry.multiValue ? entry.multiValue.map(item => item.value) : [entry.value]
    return all.concat(values.map(value => (value === '' ? key : `${key}=${value}`)))
  }, [])
  return pairs.length ? `?${pairs.join('&')}` : ''
}

function redirect (location) {
  return {
    statusCode: 301,
    statusDescription: 'Moved Permanently',
    headers: { location: { value: location } }
  }
}

// CloudFront calls this by name; it's not referenced in this file
// eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
function handler (event) {
  const request = event.request
  const host = request.headers.host ? request.headers.host.value : ''
  const uri = request.uri

  if (host.startsWith('www.')) {
    return redirect(`https://${host.slice(4)}${uri}${queryString(request.querystring)}`)
  }

  if (uri.endsWith('/')) {
    request.uri = `${uri}index.html`
    return request
  }

  // No file extension in the last segment means a page path missing its slash
  const lastSegment = uri.slice(uri.lastIndexOf('/') + 1)
  if (!lastSegment.includes('.')) {
    return redirect(`${uri}/${queryString(request.querystring)}`)
  }

  return request
}
