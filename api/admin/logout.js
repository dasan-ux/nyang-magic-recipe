// Vercel Serverless Function: 관리자 로그아웃 (v114)
// POST /api/admin/logout → 세션 쿠키 nyang_admin 만료

const auth = require('../_adminAuth');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  res.setHeader('Set-Cookie', auth.buildClearCookie());
  return res.status(200).json({ ok: true });
};
