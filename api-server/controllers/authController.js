const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');

// Registration with automatic Workspace creation
const register = async (req, res) => {
  try {
    const { email, password, fullName, workspaceName } = req.body;

    if (!email || !password || !fullName || !workspaceName) {
      return res.status(400).json({ error: 'All fields (email, password, fullName, workspaceName) are required.' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email address already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Database transaction: Create User, Workspace, and Owner Membership atomically
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email, passwordHash, fullName },
      });

      const slug = workspaceName.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Math.floor(1000 + Math.random() * 9000);

      const workspace = await tx.workspace.create({
        data: { name: workspaceName, slug },
      });

      await tx.member.create({
        data: {
          userId: user.id,
          workspaceId: workspace.id,
          role: 'OWNER',
        },
      });

      return { user, workspace };
    });

    const token = jwt.sign(
      { userId: result.user.id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: 'Account registered successfully.',
      token,
      user: { id: result.user.id, email: result.user.email, fullName: result.user.fullName },
      workspace: { id: result.workspace.id, name: result.workspace.name, slug: result.workspace.slug },
    });
  } catch (error) {
    console.error('Registration Error:', error);
    return res.status(500).json({ error: 'Internal server error during registration.' });
  }
};

// Login Controller
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          include: { workspace: true },
        },
      },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

    const primaryWorkspace = user.memberships[0]?.workspace || null;

    return res.json({
      message: 'Login successful.',
      token,
      user: { id: user.id, email: user.email, fullName: user.fullName },
      workspace: primaryWorkspace,
    });
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
};

module.exports = { register, login };