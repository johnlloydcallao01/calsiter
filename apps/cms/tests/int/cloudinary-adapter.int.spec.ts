import { describe, expect, it } from 'vitest'
import {
  getCloudinaryConfigFromEnv,
  validateCloudinaryConfig,
} from '../../src/storage/cloudinary-adapter'

describe('Cloudinary storage configuration', () => {
  it('reports the exact missing environment keys without attempting an upload', () => {
    expect(() => validateCloudinaryConfig({
      cloudName: 'cloud',
      apiKey: '',
      apiSecret: 'secret',
    })).toThrow(
      'Cloudinary storage is not configured. Set CLOUDINARY_API_KEY in the CMS environment.',
    )
  })

  it('reads the existing Cloudinary environment variable names', () => {
    expect(getCloudinaryConfigFromEnv({
      CLOUDINARY_CLOUD_NAME: 'existing-cloud',
      CLOUDINARY_API_KEY: 'existing-key',
      CLOUDINARY_API_SECRET: 'existing-secret',
    })).toEqual({
      cloudName: 'existing-cloud',
      apiKey: 'existing-key',
      apiSecret: 'existing-secret',
    })
  })

  it('accepts a complete configuration', () => {
    expect(() => validateCloudinaryConfig({
      cloudName: 'cloud',
      apiKey: 'key',
      apiSecret: 'secret',
    })).not.toThrow()
  })
})
