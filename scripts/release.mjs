import { execFileSync } from "node:child_process"
import { setTimeout as wait } from "node:timers/promises"

const repo = "Marceloski1/s-store"
const project = "s-store-web"
const scope = "cs-projects-e6fa2062"
const domain = "s-store-web.vercel.app"

function read(command, ...args) {
  return execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim()
}

function vercel(...args) {
  return JSON.parse(
    read("vercel", ...args, "--scope", scope, "--non-interactive", "--json")
  )
}

function githubHead() {
  return read(
    "gh",
    "api",
    `repos/${repo}/git/ref/heads/main`,
    "--jq",
    ".object.sha"
  )
}

function publish(sha) {
  const remote = read("git", "remote", "get-url", "--push", "origin")
  if (remote.replace(/\.git$/, "") !== `https://github.com/${repo}`) {
    throw new Error(
      "El destino de origin no coincide con el repositorio de S-Store."
    )
  }
  if (read("git", "branch", "--show-current") !== "main") {
    throw new Error("Publica desde la rama main.")
  }
  if (githubHead() === sha) return
  // Git transports the commits. gh supplies the credentials only for this push.
  execFileSync(
    "git",
    [
      "-c",
      "credential.helper=",
      "-c",
      "credential.helper=!gh auth git-credential",
      "push",
      "origin",
      `${sha}:refs/heads/main`,
    ],
    { stdio: "inherit" }
  )
}

async function request(path, type, method = "GET") {
  const response = await fetch(`https://${domain}${path}`, {
    method,
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok || !response.headers.get("content-type")?.startsWith(type)) {
    throw new Error(`Respuesta inesperada en ${path} (HTTP ${response.status})`)
  }
  return response
}

async function checkStore() {
  const home = await (await request("/", "text/html")).text()
  const catalog = await (
    await request("/api/catalog/sneakers?size=1", "application/json")
  ).json()
  if (!Array.isArray(catalog.items))
    throw new Error("El catálogo no devolvió una lista.")

  // Check Astro's real image endpoints without downloading the photos.
  const images = new Set()
  for (const [, src] of home.matchAll(
    /<img\b[^>]*?\ssrc="(\/_image\?[^"]+)"/g
  )) {
    images.add(src.replaceAll("&amp;", "&"))
  }
  if (!images.size)
    throw new Error("No se encontraron imágenes de Astro en la portada.")
  for (const src of images) await request(src, "image/", "HEAD")
  console.log(
    `Portada y API disponibles · ${catalog.total} modelos · ${images.size} imágenes verificadas`
  )
}

async function checkProduction(sha) {
  const deadline = Date.now() + 5 * 60_000
  let previous
  while (Date.now() < deadline) {
    const { deployments } = vercel(
      "list",
      project,
      "--environment",
      "production",
      "--meta",
      `githubCommitSha=${sha}`,
      "--limit",
      "1"
    )
    const deployment = deployments[0]
    const state = deployment?.state ?? "Esperando a GitHub"
    if (state !== previous) console.log(`Vercel · ${state}`)
    previous = state
    if (state === "ERROR" || state === "CANCELED") {
      throw new Error(
        `Revisa el despliegue con vercel inspect ${deployment.url} --logs --scope ${scope}`
      )
    }
    if (state === "READY") {
      const live = vercel("inspect", domain)
      if (live.id === deployment.id && live.readyState === "READY") {
        console.log(`https://${domain} · ${sha.slice(0, 8)}`)
        return
      }
    }
    await wait(8000)
  }
  throw new Error(
    "No se confirmó la publicación en cinco minutos. Repite pnpm release:check."
  )
}

try {
  const sha = read("git", "rev-parse", "HEAD")
  if (process.argv.includes("--push")) publish(sha)
  if (githubHead() !== sha)
    throw new Error("GitHub main y el commit local no coinciden.")
  console.log(`GitHub · ${repo} · main · ${sha.slice(0, 8)}`)
  await checkProduction(sha)
  await checkStore()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
