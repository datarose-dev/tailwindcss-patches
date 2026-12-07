'use strict'

const upstream = require('./upstream/lib.js')
const { obfuscateCss } = require('./obfuscate.cjs')

const compile = async (css, options) => {
  const result = await upstream.compile(css, options)
  return {
    ...result,
    build(candidates) {
      return obfuscateCss(result.build(candidates), candidates)
    },
  }
}

module.exports = { ...upstream, compile }
