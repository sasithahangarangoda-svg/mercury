import type { Step } from "react-joyride";

export const PRODUCT_TOUR_STEPS: Step[] = [
    {
        target: '[data-tour="nav-dashboard"]',
        title: "Dashboard",
        content:
            "Your daily Overview - Outstanding balances, open customers and reminder activity",
        placement: "right",
        skipBeacon:true,
    },
    {
        target: '[data-tour="nav-uploads"]',
        title: "Uploads",
        content:"Import your Debtors Analysis Excel Sheets, Review matches and settlement candidates here.",
        placement: "right",
        skipBeacon:true,
    },
    {
        target: '[data-tour="nav-customers"]',
        title: "Customers",
        content: "Manage customer contacts, WhatsApp Numbers and who is included in reminders. Send one-off messages from a customer page.",
        placement: "right",
        skipBeacon:true,
    },
    {
        target: '[data-tour="nav-invoices"]',
        title: "Invoices",
        content: "Browse open and settled invoices. Include or exclude invoices from the next WhatsApp reminder run.",
        placement: "right",
        skipBeacon:true,
    },
    {
        target: '[data-tour="nav-reports"]',
        title: "Reports",
        content: "Aging, recovery and reminder delivery stats so you can see collection performance over time",
        placement: "right",
        skipBeacon:true
    },
    {
        target: '[data-tour="nav-settings"]',
        title: "Settings",
        content:
          "Set the daily send time, payment bank details for WhatsApp messages, and appearance (theme / accent / font).",
        placement: "right",
        skipBeacon: true,
    },
    {
        target: '[data-tour="tour-finish"]',
        title: "You're ready!",
        content:
            "Start with an upload or tweak Settings → Schedule. You can replay this tour anytime from Settings → Appearance to update your preferences.",
        placement: "bottom",
        skipBeacon: true,
    },
];