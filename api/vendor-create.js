// Retired endpoint: account creation now goes through Vendor Management.
export default function handler(_req, res) {
  res.setHeader('Cache-Control','no-store');
  return res.status(410).json({error:'Use Vendor Management in the admin panel to create accounts.'});
}
