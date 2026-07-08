export default async function handler(req, res) {
  return res.status(501).json({
    error: 'Scanning is not available in serverless mode. Use the CLI locally: `npx ghostwriter scan .`',
  });
}
