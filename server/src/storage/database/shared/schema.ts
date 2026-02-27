import { sql } from "drizzle-orm";
import {
  pgTable,
  serial,
  text,
  varchar,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { createSchemaFactory } from "drizzle-zod";
import { z } from "zod";

// 用户表
export const users = pgTable(
  "users",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    phone: varchar("phone", { length: 11 }).notNull().unique(),
    nickname: varchar("nickname", { length: 128 }),
    avatar: text("avatar"),
    subscriptionType: varchar("subscription_type", { length: 20 })
      .default("free")
      .notNull(), // free/personal/enterprise
    subscriptionExpiresAt: timestamp("subscription_expires_at", {
      withTimezone: true,
    }),
    enterpriseId: varchar("enterprise_id", { length: 36 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("users_phone_idx").on(table.phone),
    index("users_subscription_type_idx").on(table.subscriptionType),
  ]
);

// 订单表
export const orders = pgTable(
  "orders",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subscriptionType: varchar("subscription_type", { length: 20 })
      .notNull(), // personal/enterprise
    amount: integer("amount").notNull(), // 单位：分
    status: varchar("status", { length: 20 })
      .default("pending")
      .notNull(), // pending/paid/cancelled
    paymentMethod: varchar("payment_method", { length: 50 }), // wechat/alipay
    transactionId: varchar("transaction_id", { length: 128 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("orders_user_id_idx").on(table.userId),
    index("orders_status_idx").on(table.status),
  ]
);

// 内容生成记录表
export const contentRecords = pgTable(
  "content_records",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    contentType: varchar("content_type", { length: 50 })
      .notNull(), // video/poster/xiaohongshu
    prompt: text("prompt").notNull(),
    resultUrl: text("result_url"),
    resultData: jsonb("result_data"), // 存储生成结果的详细信息（如视频时长、海报尺寸等）
    hasWatermark: boolean("has_watermark").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("content_records_user_id_idx").on(table.userId),
    index("content_records_content_type_idx").on(table.contentType),
    index("content_records_created_at_idx").on(table.createdAt),
  ]
);

// 场景表
export const scenarios = pgTable(
  "scenarios",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    category: varchar("category", { length: 50 }).notNull(), // acquisition/prospecting/product/objection/closing
    title: varchar("title", { length: 256 }).notNull(),
    description: text("description"),
    opening: text("opening"), // 开场白
    coreLogic: text("core_logic"), // 核心逻辑
    response: text("response"), // 常见回应
    ending: text("ending"), // 结束语
    targetCustomerType: varchar("target_customer_type", { length: 100 }), // 目标客户类型
    sortOrder: integer("sort_order").default(0).notNull(), // 排序
    isPremium: boolean("is_premium").default(false).notNull(), // 是否需要付费
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("scenarios_category_idx").on(table.category),
    index("scenarios_is_premium_idx").on(table.isPremium),
    index("scenarios_sort_order_idx").on(table.sortOrder),
  ]
);

// 场景案例表
export const scenarioCases = pgTable(
  "scenario_cases",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    scenarioId: varchar("scenario_id", { length: 36 })
      .notNull()
      .references(() => scenarios.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 256 }).notNull(),
    content: text("content").notNull(),
    type: varchar("type", { length: 20 })
      .default("text")
      .notNull(), // text/video
    url: text("url"), // 案例URL（视频或图片）
    isPremium: boolean("is_premium").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("scenario_cases_scenario_id_idx").on(table.scenarioId),
  ]
);

// 模板表
export const templates = pgTable(
  "templates",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    type: varchar("type", { length: 50 }).notNull(), // video/poster
    category: varchar("category", { length: 100 }),
    title: varchar("title", { length: 256 }).notNull(),
    description: text("description"),
    previewUrl: text("preview_url"),
    templateData: jsonb("template_data").notNull(), // 模板数据JSON
    isPremium: boolean("is_premium").default(false).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("templates_type_idx").on(table.type),
    index("templates_category_idx").on(table.category),
    index("templates_is_premium_idx").on(table.isPremium),
  ]
);

// 用户收藏表
export const userFavorites = pgTable(
  "user_favorites",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetType: varchar("target_type", { length: 50 })
      .notNull(), // scenario/template/case
    targetId: varchar("target_id", { length: 36 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("user_favorites_user_id_idx").on(table.userId),
    index("user_favorites_target_type_idx").on(table.targetType),
  ]
);

// 生成次数限制记录表
export const generationLimits = pgTable(
  "generation_limits",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    contentType: varchar("content_type", { length: 50 }).notNull(), // video/poster/xiaohongshu
    month: varchar("month", { length: 7 }).notNull(), // 格式：2024-01
    count: integer("count").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("generation_limits_user_id_idx").on(table.userId),
    index("generation_limits_content_type_idx").on(table.contentType),
    index("generation_limits_month_idx").on(table.month),
  ]
);

// 保留系统表定义（禁止删除）
export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// Zod schemas
const { createInsertSchema: createCoercedInsertSchema } = createSchemaFactory({
  coerce: { date: true },
});

// Users
export const insertUserSchema = createCoercedInsertSchema(users).pick({
  phone: true,
  nickname: true,
  avatar: true,
});

export const updateUserSchema = createCoercedInsertSchema(users)
  .pick({
    nickname: true,
    avatar: true,
    subscriptionType: true,
    subscriptionExpiresAt: true,
    enterpriseId: true,
  })
  .partial();

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;

// Orders
export const insertOrderSchema = createCoercedInsertSchema(orders).pick({
  userId: true,
  subscriptionType: true,
  amount: true,
  paymentMethod: true,
  transactionId: true,
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

// ContentRecords
export const insertContentRecordSchema = createCoercedInsertSchema(contentRecords).pick({
  userId: true,
  contentType: true,
  prompt: true,
  resultUrl: true,
  resultData: true,
  hasWatermark: true,
});

export type ContentRecord = typeof contentRecords.$inferSelect;
export type InsertContentRecord = z.infer<typeof insertContentRecordSchema>;

// Scenarios
export const insertScenarioSchema = createCoercedInsertSchema(scenarios).pick({
  category: true,
  title: true,
  description: true,
  opening: true,
  coreLogic: true,
  response: true,
  ending: true,
  targetCustomerType: true,
  sortOrder: true,
  isPremium: true,
});

export type Scenario = typeof scenarios.$inferSelect;
export type InsertScenario = z.infer<typeof insertScenarioSchema>;

// ScenarioCases
export const insertScenarioCaseSchema = createCoercedInsertSchema(scenarioCases).pick({
  scenarioId: true,
  title: true,
  content: true,
  type: true,
  url: true,
  isPremium: true,
});

export type ScenarioCase = typeof scenarioCases.$inferSelect;
export type InsertScenarioCase = z.infer<typeof insertScenarioCaseSchema>;

// Templates
export const insertTemplateSchema = createCoercedInsertSchema(templates).pick({
  type: true,
  category: true,
  title: true,
  description: true,
  previewUrl: true,
  templateData: true,
  isPremium: true,
  sortOrder: true,
});

export type Template = typeof templates.$inferSelect;
export type InsertTemplate = z.infer<typeof insertTemplateSchema>;

// UserFavorites
export const insertUserFavoriteSchema = createCoercedInsertSchema(userFavorites).pick({
  userId: true,
  targetType: true,
  targetId: true,
});

export type UserFavorite = typeof userFavorites.$inferSelect;
export type InsertUserFavorite = z.infer<typeof insertUserFavoriteSchema>;

// GenerationLimits
export const insertGenerationLimitSchema = createCoercedInsertSchema(generationLimits).pick({
  userId: true,
  contentType: true,
  month: true,
  count: true,
});

export type GenerationLimit = typeof generationLimits.$inferSelect;
export type InsertGenerationLimit = z.infer<typeof insertGenerationLimitSchema>;
