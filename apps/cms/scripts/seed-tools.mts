import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import sharp from 'sharp'
import { getPayload } from 'payload'

// Usage: pnpm exec tsx scripts/seed-tools.mts [--apply|--verify|--fill-missing-logos]
const dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(dirname, '../.env') })

const favicon = (domain: string) =>
  `https://www.google.com/s2/favicons?domain_url=https://${domain}&sz=256`
const simpleIcon = (slug: string) => `https://cdn.simpleicons.org/${slug}`

type ToolPlatform =
  | 'web'
  | 'macos'
  | 'windows'
  | 'linux'
  | 'ios'
  | 'android'
  | 'browser-extension'
  | 'api'

type ToolPricingModel =
  | 'free'
  | 'freemium'
  | 'paid'
  | 'subscription'
  | 'one-time'
  | 'usage-based'
  | 'enterprise'
  | 'contact'

type ToolSeed = {
  name: string
  slug: string
  vendorName: string
  tagline: string
  summary: string
  websiteUrl: string
  documentationUrl?: string
  pricingUrl?: string
  platforms: ToolPlatform[]
  pricingModels: ToolPricingModel[]
  hasFreeTier?: boolean
  features: { feature: string }[]
  useCases: { useCase: string }[]
  logoSourceUrl: string
  logoSourceFormat: 'image/png' | 'image/svg+xml'
}

type LogoDownloadTarget = {
  name: string
  slug: string
  logoSourceUrl: string
  logoSourceFormat: 'image/png' | 'image/svg+xml'
}

const existingToolLogoSources: Record<
  string,
  Pick<LogoDownloadTarget, 'logoSourceUrl' | 'logoSourceFormat'>
> = {
  canva: { logoSourceUrl: favicon('www.canva.com'), logoSourceFormat: 'image/png' },
  notion: { logoSourceUrl: simpleIcon('notion'), logoSourceFormat: 'image/svg+xml' },
  chatgpt: { logoSourceUrl: favicon('chatgpt.com'), logoSourceFormat: 'image/png' },
  'google-analytics': {
    logoSourceUrl: simpleIcon('googleanalytics'),
    logoSourceFormat: 'image/svg+xml',
  },
  semrush: { logoSourceUrl: simpleIcon('semrush'), logoSourceFormat: 'image/svg+xml' },
  buffer: { logoSourceUrl: simpleIcon('buffer'), logoSourceFormat: 'image/svg+xml' },
  slack: { logoSourceUrl: favicon('slack.com'), logoSourceFormat: 'image/png' },
  zapier: { logoSourceUrl: simpleIcon('zapier'), logoSourceFormat: 'image/svg+xml' },
  figma: { logoSourceUrl: simpleIcon('figma'), logoSourceFormat: 'image/svg+xml' },
  mailchimp: { logoSourceUrl: simpleIcon('mailchimp'), logoSourceFormat: 'image/svg+xml' },
}

function getExistingToolLogoTarget(tool: {
  name: string
  slug: string
  websiteUrl: string
}): LogoDownloadTarget {
  const source = existingToolLogoSources[tool.slug] ?? {
    logoSourceUrl: favicon(new URL(tool.websiteUrl).hostname),
    logoSourceFormat: 'image/png' as const,
  }
  return { name: tool.name, slug: tool.slug, ...source }
}

const tools: ToolSeed[] = [
  {
    name: 'Claude',
    slug: 'claude',
    vendorName: 'Anthropic',
    tagline: 'An AI assistant for writing, analysis, and problem solving.',
    summary:
      'Claude supports conversational research, document analysis, writing, and software development through Anthropic’s assistant experience.',
    websiteUrl: 'https://claude.ai',
    documentationUrl: 'https://docs.anthropic.com/',
    pricingUrl: 'https://www.anthropic.com/pricing',
    platforms: ['web', 'ios', 'android', 'api'],
    pricingModels: ['freemium', 'subscription', 'usage-based'],
    hasFreeTier: true,
    features: [
      { feature: 'Long-form writing and analysis' },
      { feature: 'Document and code assistance' },
    ],
    useCases: [
      { useCase: 'Reviewing and summarizing documents' },
      { useCase: 'Developing and explaining code' },
    ],
    logoSourceUrl: favicon('claude.ai'),
    logoSourceFormat: 'image/png',
  },
  {
    name: 'Google Gemini',
    slug: 'google-gemini',
    vendorName: 'Google',
    tagline: 'Google’s AI assistant for research, writing, and creative work.',
    summary:
      'Gemini provides a conversational assistant for exploring questions, generating and refining content, and completing everyday tasks.',
    websiteUrl: 'https://gemini.google.com',
    documentationUrl: 'https://ai.google.dev/gemini-api/docs',
    platforms: ['web', 'ios', 'android', 'api'],
    pricingModels: ['freemium', 'subscription', 'usage-based'],
    hasFreeTier: true,
    features: [
      { feature: 'Conversational assistance' },
      { feature: 'Text and multimodal content generation' },
    ],
    useCases: [
      { useCase: 'Researching and organizing ideas' },
      { useCase: 'Creating and revising content' },
    ],
    logoSourceUrl: favicon('gemini.google.com'),
    logoSourceFormat: 'image/png',
  },
  {
    name: 'Perplexity',
    slug: 'perplexity',
    vendorName: 'Perplexity AI',
    tagline: 'An AI-powered answer engine for web research.',
    summary:
      'Perplexity helps users investigate questions and review sourced answers, bringing web research into a conversational search experience.',
    websiteUrl: 'https://www.perplexity.ai',
    documentationUrl: 'https://www.perplexity.ai/help-center',
    pricingUrl: 'https://www.perplexity.ai/pro',
    platforms: ['web', 'ios', 'android', 'api'],
    pricingModels: ['freemium', 'subscription', 'usage-based'],
    hasFreeTier: true,
    features: [{ feature: 'Conversational web search' }, { feature: 'Source-linked answers' }],
    useCases: [
      { useCase: 'Gathering background research' },
      { useCase: 'Comparing information across sources' },
    ],
    logoSourceUrl: favicon('perplexity.ai'),
    logoSourceFormat: 'image/png',
  },
  {
    name: 'Cursor',
    slug: 'cursor',
    vendorName: 'Anysphere',
    tagline: 'An AI-enabled code editor for software development.',
    summary:
      'Cursor is a code editor with AI features designed to help developers understand, edit, and work across codebases.',
    websiteUrl: 'https://cursor.com',
    documentationUrl: 'https://docs.cursor.com',
    pricingUrl: 'https://cursor.com/pricing',
    platforms: ['macos', 'windows', 'linux'],
    pricingModels: ['freemium', 'subscription'],
    hasFreeTier: true,
    features: [
      { feature: 'Codebase-aware editing assistance' },
      { feature: 'AI-supported code generation and review' },
    ],
    useCases: [
      { useCase: 'Navigating unfamiliar codebases' },
      { useCase: 'Accelerating routine coding tasks' },
    ],
    logoSourceUrl: favicon('cursor.com'),
    logoSourceFormat: 'image/png',
  },
  {
    name: 'GitHub Copilot',
    slug: 'github-copilot',
    vendorName: 'GitHub',
    tagline: 'An AI coding assistant integrated with developer workflows.',
    summary:
      'GitHub Copilot assists with code suggestions, explanations, and development tasks in supported editors and GitHub experiences.',
    websiteUrl: 'https://github.com/features/copilot',
    documentationUrl: 'https://docs.github.com/en/copilot',
    pricingUrl: 'https://github.com/features/copilot/plans',
    platforms: ['web', 'macos', 'windows', 'linux'],
    pricingModels: ['freemium', 'subscription', 'enterprise'],
    hasFreeTier: true,
    features: [
      { feature: 'Inline code completion' },
      { feature: 'Conversational coding assistance' },
    ],
    useCases: [
      { useCase: 'Generating and explaining code' },
      { useCase: 'Supporting development in an IDE' },
    ],
    logoSourceUrl: 'https://cdn.simpleicons.org/githubcopilot',
    logoSourceFormat: 'image/svg+xml',
  },
  {
    name: 'Midjourney',
    slug: 'midjourney',
    vendorName: 'Midjourney',
    tagline: 'A generative AI tool for creating images from prompts.',
    summary:
      'Midjourney helps users create and explore visual concepts using text prompts and image-generation workflows.',
    websiteUrl: 'https://www.midjourney.com',
    documentationUrl: 'https://docs.midjourney.com/',
    pricingUrl: 'https://www.midjourney.com/plans',
    platforms: ['web'],
    pricingModels: ['subscription'],
    features: [
      { feature: 'Prompt-based image generation' },
      { feature: 'Visual concept exploration' },
    ],
    useCases: [
      { useCase: 'Creating concept art and illustrations' },
      { useCase: 'Exploring visual directions for projects' },
    ],
    logoSourceUrl: favicon('midjourney.com'),
    logoSourceFormat: 'image/png',
  },
  {
    name: 'Runway',
    slug: 'runway',
    vendorName: 'Runway AI',
    tagline: 'Creative AI tools for generating and editing video.',
    summary:
      'Runway provides AI-assisted creative workflows for producing and editing video and other visual media.',
    websiteUrl: 'https://runwayml.com',
    documentationUrl: 'https://help.runwayml.com/',
    pricingUrl: 'https://runwayml.com/pricing',
    platforms: ['web'],
    pricingModels: ['freemium', 'subscription', 'enterprise'],
    hasFreeTier: true,
    features: [
      { feature: 'AI-assisted video generation' },
      { feature: 'Visual media editing tools' },
    ],
    useCases: [
      { useCase: 'Producing short-form video concepts' },
      { useCase: 'Editing creative video projects' },
    ],
    logoSourceUrl: favicon('runwayml.com'),
    logoSourceFormat: 'image/png',
  },
  {
    name: 'Grammarly',
    slug: 'grammarly',
    vendorName: 'Grammarly',
    tagline: 'Writing assistance for clearer everyday communication.',
    summary:
      'Grammarly offers writing support that helps users review and improve text across supported apps and workflows.',
    websiteUrl: 'https://www.grammarly.com',
    documentationUrl: 'https://support.grammarly.com/',
    pricingUrl: 'https://www.grammarly.com/plans',
    platforms: ['web', 'macos', 'windows', 'ios', 'android', 'browser-extension'],
    pricingModels: ['freemium', 'subscription', 'enterprise'],
    hasFreeTier: true,
    features: [
      { feature: 'Writing and grammar suggestions' },
      { feature: 'Tone and clarity assistance' },
    ],
    useCases: [
      { useCase: 'Reviewing emails and documents' },
      { useCase: 'Improving clarity in written communication' },
    ],
    logoSourceUrl: favicon('grammarly.com'),
    logoSourceFormat: 'image/png',
  },
  {
    name: 'Adobe Firefly',
    slug: 'adobe-firefly',
    vendorName: 'Adobe',
    tagline: 'Generative AI tools for creative content workflows.',
    summary:
      'Adobe Firefly offers generative AI capabilities for creating and editing visual content within Adobe’s creative ecosystem.',
    websiteUrl: 'https://firefly.adobe.com',
    documentationUrl: 'https://helpx.adobe.com/firefly/',
    pricingUrl: 'https://www.adobe.com/products/firefly/plans.html',
    platforms: ['web'],
    pricingModels: ['freemium', 'subscription'],
    hasFreeTier: true,
    features: [
      { feature: 'Generative image creation and editing' },
      { feature: 'AI-assisted creative workflows' },
    ],
    useCases: [
      { useCase: 'Creating visual assets for projects' },
      { useCase: 'Editing images with generative tools' },
    ],
    logoSourceUrl: favicon('firefly.adobe.com'),
    logoSourceFormat: 'image/png',
  },
  {
    name: 'Microsoft Copilot',
    slug: 'microsoft-copilot',
    vendorName: 'Microsoft',
    tagline: 'An AI assistant for search, writing, and everyday tasks.',
    summary:
      'Microsoft Copilot helps users ask questions, create content, and complete tasks through Microsoft’s assistant experience.',
    websiteUrl: 'https://copilot.microsoft.com',
    documentationUrl: 'https://support.microsoft.com/copilot',
    platforms: ['web', 'windows', 'ios', 'android'],
    pricingModels: ['freemium', 'subscription', 'enterprise'],
    hasFreeTier: true,
    features: [
      { feature: 'Conversational question answering' },
      { feature: 'Writing and content assistance' },
    ],
    useCases: [
      { useCase: 'Exploring questions and ideas' },
      { useCase: 'Drafting and refining everyday content' },
    ],
    logoSourceUrl: favicon('copilot.microsoft.com'),
    logoSourceFormat: 'image/png',
  },
]

async function downloadLogo(tool: LogoDownloadTarget) {
  const response = await fetch(tool.logoSourceUrl, { signal: AbortSignal.timeout(20_000) })
  if (!response.ok) {
    throw new Error(`Logo download for ${tool.name} failed with HTTP ${response.status}.`)
  }

  const contentType = response.headers.get('content-type')?.split(';')[0]
  if (contentType !== tool.logoSourceFormat) {
    throw new Error(
      `Unexpected logo type for ${tool.name}: ${contentType ?? 'missing content type'}.`,
    )
  }

  const source = Buffer.from(await response.arrayBuffer())
  if (source.length === 0 || source.length > 2_000_000) {
    throw new Error(`Logo for ${tool.name} has an invalid size (${source.length} bytes).`)
  }

  const data = await sharp(source)
    .resize(256, 256, {
      fit: 'contain',
      background: { r: 255, g: 255, b: 255, alpha: 0 },
    })
    .png()
    .toBuffer()

  return {
    data,
    filename: `tool-logo-${tool.slug}.png`,
  }
}

async function main() {
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })

  try {
    const current = await payload.find({
      collection: 'tools',
      limit: 1,
      depth: 0,
      draft: true,
      overrideAccess: true,
    })
    const existing = await payload.find({
      collection: 'tools',
      where: { slug: { in: tools.map(({ slug }) => slug) } },
      limit: tools.length + 1,
      depth: 0,
      draft: true,
      overrideAccess: true,
    })
    const logoLabels = tools.map(({ name }) => `Calsiter tool directory logo: ${name}`)
    const existingLogos = await payload.find({
      collection: 'media',
      where: { alt: { in: logoLabels } },
      limit: tools.length + 1,
      depth: 0,
      overrideAccess: true,
    })

    console.log(`Current tools count: ${current.totalDocs}`)
    const fillMissingLogos = process.argv.includes('--fill-missing-logos')
    if (!fillMissingLogos) console.log(`New records planned: ${tools.length}`)

    const verifySeededRecords = async () => {
      const verification = await payload.find({
        collection: 'tools',
        where: { slug: { in: tools.map(({ slug }) => slug) } },
        limit: tools.length + 1,
        depth: 1,
        draft: true,
        overrideAccess: true,
      })
      const expectedLabels = new Map(
        tools.map(({ name, slug }) => [slug, `Calsiter tool directory logo: ${name}`]),
      )
      const verified = verification.docs.filter((record) => {
        const logo = record.logo
        return (
          record.status === 'draft' &&
          typeof logo === 'object' &&
          logo !== null &&
          logo.alt === expectedLabels.get(record.slug ?? '') &&
          typeof logo.cloudinaryURL === 'string' &&
          logo.cloudinaryURL.startsWith('https://')
        )
      })
      if (verification.totalDocs !== tools.length || verified.length !== tools.length) {
        throw new Error(
          `Verification failed: expected 10 draft tools with uploaded logos; ` +
            `found ${verification.totalDocs} tools and ${verified.length} verified logos.`,
        )
      }
      return verification.docs
    }

    if (process.argv.includes('--verify')) {
      const verified = await verifySeededRecords()
      console.log(`Verified ${verified.length} draft tool records with Cloudinary logo URLs.`)
      console.log(
        JSON.stringify(
          verified.map(({ id, slug, logo }) => ({
            id,
            slug,
            logoId: typeof logo === 'object' && logo !== null ? logo.id : logo,
          })),
          null,
          2,
        ),
      )
      return
    }

    if (fillMissingLogos) {
      const allTools = await payload.find({
        collection: 'tools',
        limit: 1000,
        depth: 1,
        draft: true,
        overrideAccess: true,
      })
      if (allTools.totalDocs > allTools.docs.length) {
        throw new Error(
          `Tool query was truncated (${allTools.docs.length} of ${allTools.totalDocs}); refusing partial repair.`,
        )
      }

      const missingLogos = allTools.docs.filter((tool) => {
        const logo = tool.logo
        return !(
          typeof logo === 'object' &&
          logo !== null &&
          (typeof logo.cloudinaryURL === 'string' || typeof logo.url === 'string')
        )
      })
      console.log(`Tool records missing a usable logo: ${missingLogos.length}`)
      if (missingLogos.length === 0) {
        console.log('Every tool record already has a populated logo.')
        return
      }

      const targets = missingLogos.map(getExistingToolLogoTarget)
      console.log('Downloading and validating every missing logo before writing records...')
      const logos = await Promise.all(targets.map(downloadLogo))
      console.log(`Validated ${logos.length} PNG logos.`)

      if (!process.argv.includes('--apply')) {
        console.log(
          `Inspection only. Pass --fill-missing-logos --apply to attach logos to ${missingLogos.length} tools.`,
        )
        return
      }

      const missingCloudinarySettings = [
        'CLOUDINARY_CLOUD_NAME',
        'CLOUDINARY_API_KEY',
        'CLOUDINARY_API_SECRET',
      ].filter((name) => !process.env[name])
      if (missingCloudinarySettings.length > 0) {
        throw new Error(
          `Missing required Cloudinary settings: ${missingCloudinarySettings.join(', ')}`,
        )
      }

      const logoLabels = targets.map(({ slug }) => `Calsiter tool logo: ${slug}`)
      const existingMedia = await payload.find({
        collection: 'media',
        where: { alt: { in: logoLabels } },
        limit: targets.length + 1,
        depth: 0,
        overrideAccess: true,
      })
      if (existingMedia.totalDocs > existingMedia.docs.length) {
        throw new Error(
          'Seed logo media query was truncated; refusing to attach incomplete results.',
        )
      }
      const mediaByAlt = new Map(existingMedia.docs.map((media) => [media.alt, media]))
      if (mediaByAlt.size !== existingMedia.docs.length) {
        throw new Error('Duplicate tool-logo media labels found; refusing ambiguous assignments.')
      }

      const attached: Array<{
        id: number | string
        slug: string
        status: string
        logoId: number | string
      }> = []
      for (const [index, tool] of missingLogos.entries()) {
        const alt = `Calsiter tool logo: ${tool.slug}`
        let media = mediaByAlt.get(alt)
        if (media && typeof media.cloudinaryURL !== 'string' && typeof media.url !== 'string') {
          throw new Error(`Existing media for ${tool.slug} has no usable Cloudinary URL.`)
        }
        if (!media) {
          media = await payload.create({
            collection: 'media',
            data: { alt },
            file: {
              data: logos[index].data,
              mimetype: 'image/png',
              name: logos[index].filename,
              size: logos[index].data.length,
            },
            overrideAccess: true,
          })
        }

        await payload.update({
          collection: 'tools',
          id: tool.id,
          data: { logo: media.id, status: tool.status },
          draft: tool.status === 'draft',
          overrideAccess: true,
        })
        attached.push({
          id: tool.id,
          slug: tool.slug,
          status: tool.status,
          logoId: media.id,
        })
        console.log(`Attached logo ${media.id} to ${tool.slug} (${tool.status}).`)
      }

      const verification = await payload.find({
        collection: 'tools',
        limit: 1000,
        depth: 1,
        draft: true,
        overrideAccess: true,
      })
      const withoutUsableLogo = verification.docs.filter((tool) => {
        const logo = tool.logo
        return !(
          typeof logo === 'object' &&
          logo !== null &&
          (typeof logo.cloudinaryURL === 'string' || typeof logo.url === 'string')
        )
      })
      if (
        verification.totalDocs !== allTools.totalDocs ||
        verification.docs.length !== allTools.docs.length ||
        withoutUsableLogo.length > 0
      ) {
        throw new Error(
          `Logo repair verification failed: ${withoutUsableLogo.length} of ${verification.totalDocs} tools still lack a usable logo.`,
        )
      }

      console.log(
        `Verified usable logo relations on all ${verification.totalDocs} tool records without changing publication statuses.`,
      )
      console.log(JSON.stringify(attached, null, 2))
      return
    }

    if (existing.totalDocs > 0) {
      throw new Error(
        `Tool slugs already exist: ${existing.docs.map(({ slug }) => slug).join(', ')}`,
      )
    }
    if (existingLogos.totalDocs > 0) {
      throw new Error('Seed logo media already exists; refusing to create duplicate uploads.')
    }

    console.log('Downloading and validating all 10 logo images before writing records...')
    const logos = await Promise.all(tools.map(async (tool) => downloadLogo(tool)))
    console.log(`Validated ${logos.length} PNG logos.`)

    if (!process.argv.includes('--apply')) {
      console.log('Inspection only. Pass --apply to upload logos and create the 10 draft records.')
      return
    }

    const missingCloudinarySettings = [
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET',
    ].filter((name) => !process.env[name])
    if (missingCloudinarySettings.length > 0) {
      throw new Error(
        `Missing required Cloudinary settings: ${missingCloudinarySettings.join(', ')}`,
      )
    }

    const created: Array<{ id: number | string; slug: string; logoId: number | string }> = []
    for (const [index, tool] of tools.entries()) {
      const logoLabel = `Calsiter tool directory logo: ${tool.name}`
      const logo = await payload.create({
        collection: 'media',
        data: { alt: logoLabel },
        file: {
          data: logos[index].data,
          mimetype: 'image/png',
          name: logos[index].filename,
          size: logos[index].data.length,
        },
        overrideAccess: true,
      })

      const {
        logoSourceUrl: _logoSourceUrl,
        logoSourceFormat: _logoSourceFormat,
        ...toolData
      } = tool
      const record = await payload.create({
        collection: 'tools',
        data: {
          ...toolData,
          logo: logo.id,
          status: 'draft',
          verificationStatus: 'unverified',
        },
        draft: true,
        overrideAccess: true,
      })
      created.push({ id: record.id, slug: record.slug, logoId: logo.id })
      console.log(`Created ${record.slug} (tool ${record.id}, logo ${logo.id}).`)
    }

    if (created.length !== tools.length) {
      throw new Error(`Expected to create 10 tool records, created ${created.length}.`)
    }

    const verified = await verifySeededRecords()
    console.log(`Verified ${verified.length} draft tool records, each with an uploaded logo.`)
    console.log(JSON.stringify(created, null, 2))
  } finally {
    await payload.destroy()
  }
}

main().catch((error: unknown) => {
  console.error('Tool seeding failed:', error)
  process.exitCode = 1
})
