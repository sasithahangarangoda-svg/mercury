import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const demoEmail = process.env.DEMO_USER_EMAIL;
const demoPassword = process.env.DEMO_USER_PASSWORD;

if (!supabaseUrl || !secretKey || !demoEmail || !demoPassword) {
  throw new Error(
    "Missing required env vars: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, DEMO_USER_EMAIL, DEMO_USER_PASSWORD",
  );
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

async function main() {
  const { data: userList, error: listError } = await supabase.auth.admin.listUsers();

  if (listError) {
    throw listError;
  }

  const existingUser = userList.users.find((user) => user.email === demoEmail);

  if (existingUser) {
    const { error: updateError } = await supabase.auth.admin.updateUserById(existingUser.id, {
      password: demoPassword,
      email_confirm: true,
      user_metadata: {
        role: "admin",
      },
    });

    if (updateError) {
      throw updateError;
    }

    console.log(`Demo user already existed. Password reset for ${demoEmail}`);
    return;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email: demoEmail,
    password: demoPassword,
    email_confirm: true,
    user_metadata: {
      role: "admin",
    },
  });

  if (error) {
    throw error;
  }

  console.log(`Demo user created successfully: ${data.user.email}`);
}

main().catch((error) => {
  console.error("Failed to seed demo user:", error);
  process.exit(1);
});
