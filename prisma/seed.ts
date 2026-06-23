import { PrismaClient } from "@prisma/client";
import { randomBytes } from "crypto";

const prisma = new PrismaClient();

function generateApiKey(): string {
  return `sk_live_${randomBytes(24).toString("hex")}`;
}

async function main() {
  const apiKey = generateApiKey();

  const app = await prisma.app.create({
    data: {
      name: "Demo App",
      apiKey,
      planTier: "FREE",
    },
  });

  const user = await prisma.user.create({
    data: {
      appId: app.id,
      externalId: "user_demo_001",
      email: "demo@opensub-haven.dev",
    },
  });

  const iosProduct = await prisma.product.create({
    data: {
      appId: app.id,
      name: "Pro Monthly",
      identifier: "com.demo.pro.monthly",
      platform: "IOS",
    },
  });

  const androidProduct = await prisma.product.create({
    data: {
      appId: app.id,
      name: "Pro Monthly",
      identifier: "com.demo.pro.monthly",
      platform: "ANDROID",
    },
  });

  await prisma.webhookEndpoint.create({
    data: {
      appId: app.id,
      url: "https://example.com/webhooks/opensub",
      secret: randomBytes(32).toString("hex"),
      enabled: true,
    },
  });

  await prisma.apiKey.create({
    data: {
      appId: app.id,
      key: generateApiKey(),
      name: "Default API Key",
      planTier: "FREE",
    },
  });

  console.log("Seed complete:");
  console.log(`  App ID: ${app.id}`);
  console.log(`  API Key: ${apiKey}`);
  console.log(`  User ID: ${user.id}`);
  console.log(`  iOS Product ID: ${iosProduct.id}`);
  console.log(`  Android Product ID: ${androidProduct.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
