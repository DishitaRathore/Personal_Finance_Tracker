import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET is missing or too short')
}

export function generateToken(user) {
  return jwt.sign(
    {
      role: user.role
    },
    JWT_SECRET,
    {
      algorithm: 'HS256',
      subject: String(user.id),
      expiresIn: '1h',
      issuer: 'finsight-api',
      audience: 'finsight-client'
    }
  )
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET, {
    algorithms: ['HS256'],
    issuer: 'finsight-api',
    audience: 'finsight-client'
  })
}