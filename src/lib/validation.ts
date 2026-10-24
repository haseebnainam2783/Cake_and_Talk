import { z } from "zod";

// UAE-friendly but permissive: 8–15 digits, optional leading +.
export const phoneSchema = z
  .string()
  .trim()
  .refine(
    (v) =>
      /^\+?[\d\s()-]{8,20}$/.test(v) &&
      v.replace(/\D/g, "").length >= 8 &&
      v.replace(/\D/g, "").length <= 15,
    {
      message: "Please enter a valid phone number, e.g. +971 50 123 4567.",
    },
  );

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please enter a valid email address.")
  .max(254);

export const checkoutSchema = z
  .object({
    email: emailSchema,
    phone: phoneSchema,
    fulfilment: z.enum(["delivery", "pickup"]),
    area: z.string().trim().max(120).optional().default(""),
    address: z.string().trim().max(400).optional().default(""),
    notes: z.string().trim().max(500).optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.fulfilment === "delivery") {
      if (!v.area)
        ctx.addIssue({
          path: ["area"],
          code: "custom",
          message: "Please enter your area in Dubai.",
        });
      if (!v.address || v.address.length < 5)
        ctx.addIssue({
          path: ["address"],
          code: "custom",
          message: "Please enter your building, street or villa.",
        });
    }
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;
