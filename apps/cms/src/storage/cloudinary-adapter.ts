import type { Adapter, GeneratedAdapter } from '@payloadcms/plugin-cloud-storage/types'
import { v2 as cloudinary } from 'cloudinary'
import type { UploadApiResponse } from 'cloudinary'

export interface CloudinaryAdapterArgs {
  cloudName: string
  apiKey: string
  apiSecret: string
  folder?: string
}

const cloudinaryCredentialNames = {
  cloudName: 'CLOUDINARY_CLOUD_NAME',
  apiKey: 'CLOUDINARY_API_KEY',
  apiSecret: 'CLOUDINARY_API_SECRET',
} as const

export function getCloudinaryConfigFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): CloudinaryAdapterArgs {
  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME?.trim() ?? '',
    apiKey: env.CLOUDINARY_API_KEY?.trim() ?? '',
    apiSecret: env.CLOUDINARY_API_SECRET?.trim() ?? '',
  }
}

export function validateCloudinaryConfig(config: CloudinaryAdapterArgs): void {
  const missing = (Object.keys(cloudinaryCredentialNames) as Array<keyof typeof cloudinaryCredentialNames>)
    .filter((key) => !config[key]?.trim())
    .map((key) => cloudinaryCredentialNames[key])

  if (missing.length > 0) {
    throw new Error(
      `Cloudinary storage is not configured. Set ${missing.join(', ')} in the CMS environment.`,
    )
  }
}

export const cloudinaryAdapter = ({
  cloudName,
  apiKey,
  apiSecret,
  folder = 'uploads',
}: CloudinaryAdapterArgs): Adapter => {
  return ({ prefix }) => {
    const configureCloudinary = () => {
      validateCloudinaryConfig({ cloudName, apiKey, apiSecret })
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      })
    }

    const adapter: GeneratedAdapter = {
      name: 'cloudinary',
      handleUpload: async ({ file, data }) => {
        configureCloudinary()

        try {
          const uploadOptions = {
            folder: prefix ? `${folder}/${prefix}` : folder,
            public_id: file.filename.replace(/\.[^/.]+$/, ''),
            use_filename: true,
            unique_filename: false,
            overwrite: false,
            resource_type: 'auto' as const,
          }

          const result: UploadApiResponse = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
              uploadOptions,
              (error, result) => {
                if (error) {
                  reject(error)
                } else if (result) {
                  resolve(result)
                } else {
                  reject(new Error('Cloudinary returned an empty upload result.'))
                }
              },
            )

            uploadStream.end(file.buffer)
          })

          data.cloudinaryPublicId = result.public_id
          data.cloudinaryURL = result.secure_url
          data.url = result.secure_url
          data.filename = result.public_id
          data.filesize = result.bytes
          data.width = result.width
          data.height = result.height
          data.mimeType = `${result.resource_type}/${result.format}`
        } catch (error) {
          console.error(
            'Cloudinary upload failed:',
            error instanceof Error ? error.message : 'Unknown error',
          )
          throw error
        }
      },

      handleDelete: async ({ doc, filename }) => {
        configureCloudinary()
        const docWithCloudinary = doc as { cloudinaryPublicId?: string }
        const publicId = docWithCloudinary.cloudinaryPublicId || filename
        await cloudinary.uploader.destroy(publicId)
      },

      generateURL: ({ filename }) => {
        configureCloudinary()
        return cloudinary.url(filename, {
          secure: true,
          fetch_format: 'auto',
          quality: 'auto',
        })
      },

      staticHandler: async (_req, { params }) => {
        configureCloudinary()
        const cloudinaryURL = cloudinary.url(params.filename, {
          secure: true,
          fetch_format: 'auto',
          quality: 'auto',
        })

        return Response.redirect(cloudinaryURL, 302)
      },

      fields: [
        {
          name: 'cloudinaryPublicId',
          type: 'text',
          admin: {
            readOnly: true,
          },
        },
        {
          name: 'cloudinaryURL',
          type: 'text',
          admin: {
            readOnly: true,
          },
        },
      ],
    }

    return adapter
  }
}
