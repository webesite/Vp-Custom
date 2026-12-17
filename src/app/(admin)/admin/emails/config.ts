export type EmailEvent =
  | "order_received"
  | "order_confirmed"
  | "order_shipped"
  | "order_delivered"
  | "order_cancelled"
  | "order_returned"
  | "staff_new_order"
  | "staff_status_change";

export interface EmailStaffMember {
  name: string;
  email: string;
  events: EmailEvent[];
}

export interface EmailSettings {
  enabled: boolean;
  smtp: {
    host: string;
    port: number;
    user: string;
    pass?: string;
    secure: boolean;
  };
  fromName: string;
  fromEmail: string;
  replyTo: string;
  publicUrl: string;
  staff: EmailStaffMember[];
}

export interface EmailTemplate {
  enabled: boolean;
  subject: string;
  body: string;
}

export const TEMPLATE_INFO: Record<EmailEvent, { label: string; who: "customer" | "staff"; when: string }> = {
  order_received: { label: "Order received", who: "customer", when: "Right after checkout" },
  order_confirmed: { label: "Order confirmed", who: "customer", when: "When marked Confirmed" },
  order_shipped: { label: "Order shipped", who: "customer", when: "When marked Shipped" },
  order_delivered: { label: "Order delivered", who: "customer", when: "When marked Delivered" },
  order_cancelled: { label: "Order cancelled", who: "customer", when: "When marked Cancelled" },
  order_returned: { label: "Order returned", who: "customer", when: "When marked Returned" },
  staff_new_order: { label: "New order alert", who: "staff", when: "Right after checkout" },
  staff_status_change: { label: "Status change alert", who: "staff", when: "When an order changes status" },
};

export const PLACEHOLDERS: { key: string; help: string }[] = [
  { key: "{{order_name}}", help: "Order number, e.g. #1042" },
  { key: "{{customer_name}}", help: "Customer full name" },
  { key: "{{total}}", help: "Order total with currency" },
  { key: "{{status}}", help: "Current order status" },
  { key: "{{address}}", help: "Delivery address" },
  { key: "{{store_name}}", help: "Store name" },
];

export const DEFAULT_TEMPLATES: Record<EmailEvent, EmailTemplate> = {
  order_received: {
    enabled: true,
    subject: "Order {{order_name}} received — {{store_name}}",
    body: "<p>Hi <strong>{{customer_name}}</strong>,</p><p>Thank you for your order <strong>{{order_name}}</strong>. Our team will confirm and dispatch it shortly.</p>",
  },
  order_confirmed: {
    enabled: true,
    subject: "Order {{order_name}} confirmed — {{store_name}}",
    body: "<p>Hi <strong>{{customer_name}}</strong>,</p><p>Your order <strong>{{order_name}}</strong> has been confirmed and is being packed for delivery.</p>",
  },
  order_shipped: {
    enabled: true,
    subject: "Order {{order_name}} is on the way — {{store_name}}",
    body: "<p>Hi <strong>{{customer_name}}</strong>,</p><p>Your order <strong>{{order_name}}</strong> is out for delivery to <strong>{{address}}</strong>. Please keep your phone nearby.</p>",
  },
  order_delivered: {
    enabled: true,
    subject: "Order {{order_name}} delivered — {{store_name}}",
    body: "<p>Hi <strong>{{customer_name}}</strong>,</p><p>Your order <strong>{{order_name}}</strong> has been delivered. Thank you for shopping with <strong>{{store_name}}</strong>!</p>",
  },
  order_cancelled: {
    enabled: true,
    subject: "Order {{order_name}} cancelled — {{store_name}}",
    body: "<p>Hi <strong>{{customer_name}}</strong>,</p><p>Your order <strong>{{order_name}}</strong> has been cancelled. Message us on WhatsApp anytime if you need assistance.</p>",
  },
  order_returned: {
    enabled: true,
    subject: "Order {{order_name}} return processed — {{store_name}}",
    body: "<p>Hi <strong>{{customer_name}}</strong>,</p><p>Your return for order <strong>{{order_name}}</strong> has been processed.</p>",
  },
  staff_new_order: {
    enabled: true,
    subject: "New order {{order_name}} ({{total}})",
    body: "<p>A new cash-on-delivery order <strong>{{order_name}}</strong> was placed by <strong>{{customer_name}}</strong>.</p><p>Please call the customer to confirm it.</p>",
  },
  staff_status_change: {
    enabled: true,
    subject: "Order {{order_name}} is now {{status}}",
    body: "<p>Order <strong>{{order_name}}</strong> for <strong>{{customer_name}}</strong> changed status to <strong>{{status}}</strong>.</p>",
  },
};
