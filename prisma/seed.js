import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const INPUT = path.join(process.cwd(), "prisma", "data.csv");

const transformPath = path.join(process.cwd(), "src/utils/transform.js");
const { toFloatOrNull, sqftToSqm, normalizeString, parseDateOrNull } = await import(transformPath);

async function main() {
  console.log("Seed script starting...");

  if (!fs.existsSync(INPUT)) {
    console.error("CSV file not found:", INPUT);
    process.exit(1);
  }

  const content = fs.readFileSync(INPUT, "utf8");
  const records = parse(content, { columns: true, skip_empty_lines: true, trim: true });

  console.log(`Parsed ${records.length} rows from data.csv`);

  let created = 0;
  let skipped = 0;

  for (const [index, row] of records.entries()) {
    try {
      const data = {
        projectName: normalizeString(row.name) || "Unnamed Project",
        address: normalizeString(row.address_line1),
        city: normalizeString(row.city),
        state: normalizeString(row.state),
        postalCode: normalizeString(row.zip),
        zoningCode: normalizeString(row.zoning_code)?.toUpperCase() || null,
        zoneType: normalizeString(row.zone_type),
        parcelNumber: normalizeString(row.apn),
        areaSqM: sqftToSqm(row.lot_size_sqft),
        latitude: toFloatOrNull(row.lat),
        longitude: toFloatOrNull(row.lon),
        notes: [
          normalizeString(row.notes),
          normalizeString(row.land_use) ? `Land use: ${normalizeString(row.land_use)}` : null,
          normalizeString(row.status) ? `Status: ${normalizeString(row.status)}` : null,
          normalizeString(row.owner_name) ? `Owner: ${normalizeString(row.owner_name)}` : null,
          normalizeString(row.priority) ? `Priority: ${normalizeString(row.priority)}` : null,
        ].filter(Boolean).join(" | ") || null,
        createdAt: parseDateOrNull(row.created_at),
        updatedAt: parseDateOrNull(row.updated_at),
      };

      if (!data.parcelNumber && !data.address) { skipped++; continue; }

      const existing = await prisma.project.findFirst({
        where: {
          OR: [
            data.parcelNumber ? { parcelNumber: data.parcelNumber } : null,
            data.address && data.postalCode ? { address: data.address, postalCode: data.postalCode } : null,
          ].filter(Boolean),
        },
      });

      if (existing) { skipped++; continue; }

      await prisma.project.create({ data });
      created++;
    } catch (err) {
      console.error(`Row ${index + 1} failed:`, err.message || err);
      skipped++;
    }
  }

  console.log(`Seed finished — Created: ${created}, Skipped: ${skipped}`);
  await prisma.$disconnect();
}

await main().catch(async (err) => {
  console.error("Seeding failed:", err);
  await prisma.$disconnect();
  process.exit(1);
});
