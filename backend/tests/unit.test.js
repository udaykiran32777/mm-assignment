const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { JWT_SECRET, requireProjectMaintainer } = require('../src/middleware/auth');

describe('Lightweight Unit Tests', () => {
  describe('Password Hashing & Authentication Helpers', () => {
    test('bcrypt hashes password and verifies correctly', async () => {
      const password = 'mySecretPassword123';
      const hash = await bcrypt.hash(password, 10);
      expect(hash).not.toBe(password);
      
      const isValid = await bcrypt.compare(password, hash);
      expect(isValid).toBe(true);

      const isInvalid = await bcrypt.compare('wrongPassword', hash);
      expect(isInvalid).toBe(false);
    });

    test('JWT token signs and decodes valid payload', () => {
      const payload = { userId: 42 };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
      expect(typeof token).toBe('string');

      const decoded = jwt.verify(token, JWT_SECRET);
      expect(decoded.userId).toBe(42);
    });
  });

  describe('Validation Schemas (Zod)', () => {
    const signupSchema = z.object({
      name: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(6)
    });

    const projectSchema = z.object({
      name: z.string().min(2),
      key: z.string().min(2).max(10).toUpperCase(),
      description: z.string().optional()
    });

    test('validates valid user signup data', () => {
      const valid = signupSchema.safeParse({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'securePassword123'
      });
      expect(valid.success).toBe(true);
    });

    test('rejects invalid email and short password', () => {
      const invalidEmail = signupSchema.safeParse({
        name: 'Jane',
        email: 'not-an-email',
        password: '123'
      });
      expect(invalidEmail.success).toBe(false);
    });

    test('converts project key to uppercase', () => {
      const proj = projectSchema.parse({
        name: 'Mobile Core',
        key: 'mob'
      });
      expect(proj.key).toBe('MOB');
    });
  });

  describe('RBAC Middleware Logic', () => {
    test('requireProjectMaintainer permits maintainers and rejects non-maintainers', () => {
      const reqMaintainer = { projectMember: { role: 'maintainer' } };
      const reqMember = { projectMember: { role: 'member' } };
      const next = jest.fn();

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };

      // Test Maintainer
      requireProjectMaintainer(reqMaintainer, res, next);
      expect(next).toHaveBeenCalled();

      // Test Member
      requireProjectMaintainer(reqMember, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        error: expect.objectContaining({ code: 'FORBIDDEN' })
      }));
    });
  });
});
