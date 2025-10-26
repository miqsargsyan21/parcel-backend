// src/controllers/projectsController.js
import prisma from '../prisma.js';
import { normalizeProjectInput } from '../utils/normalize.js';

function parsePagination(req) {
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export async function listProjects(req, res) {
  try {
    const { q, zoning_code, zone_type, address, city, state } = req.query;
    const { limit, skip, page } = parsePagination(req);

    // Build where
    const where = {};
    if (zoning_code) where.zoningCode = zoning_code;
    if (zone_type) where.zoneType = zone_type;
    if (address) where.address = { contains: address };
    if (city) where.city = { contains: city };
    if (state) where.state = { contains: state };

    if (q) {
      const or = [
        { projectName: { contains: q } },
        { address: { contains: q } },
        { zoningCode: { contains: q } },
        { parcelNumber: { contains: q } },
        { notes: { contains: q } }
      ].filter(Boolean);
      if (or.length) where.OR = or;
    }

    const [total, data] = await Promise.all([
      prisma.project.count({ where }),
      prisma.project.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip
      })
    ]);

    res.json({ data, meta: { total, page, limit } });
  } catch (err) {
    console.error('listProjects error', err);
    res.status(500).json({ error: { message: 'Server error' } });
  }
}

export async function getProject(req, res) {
  try {
    const { id } = req.params;
    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return res.status(404).json({ error: { message: 'Project not found' } });
    res.json(project);
  } catch (err) {
    console.error('getProject error', err);
    res.status(500).json({ error: { message: 'Server error' } });
  }
}

export async function createProject(req, res) {
  try {
    const data = normalizeProjectInput(req.body);
    const required = ['projectName', 'address', 'zoningCode', 'zoneType'];
    const missing = required.filter(f => !data[f]);
    if (missing.length) {
      return res.status(400).json({ error: { message: 'Validation error', fields: missing } });
    }
    const created = await prisma.project.create({ data });
    res.status(201).json(created);
  } catch (err) {
    console.error('createProject error', err);
    res.status(500).json({ error: { message: 'Create failed' } });
  }
}

export async function updateProject(req, res) {
  try {
    const { id } = req.params;
    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: { message: 'Project not found' } });

    const data = normalizeProjectInput(req.body);
    const updated = await prisma.project.update({ where: { id }, data });
    res.json(updated);
  } catch (err) {
    console.error('updateProject error', err);
    res.status(500).json({ error: { message: 'Update failed' } });
  }
}

export async function deleteProject(req, res) {
  try {
    const { id } = req.params;
    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: { message: 'Project not found' } });

    await prisma.project.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    console.error('deleteProject error', err);
    res.status(500).json({ error: { message: 'Delete failed' } });
  }
}
