const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Parse .env.local
const envPath = path.join(__dirname, '.env.local');
if (!fs.existsSync(envPath)) {
  console.error("Error: .env.local file not found.");
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    const key = match[1];
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.substring(1, value.length - 1);
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.substring(1, value.length - 1);
    }
    env[key] = value.trim();
  }
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Error: Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function setup() {
  console.log("Checking if 'profiles' table is created in the database...");
  const { data: testSelect, error: selectError } = await supabase
    .from('profiles')
    .select('id')
    .limit(1);

  if (selectError && selectError.message.includes("Could not find the table")) {
    console.error("\n[WARNING] The 'profiles' table does not exist yet.");
    console.error("Please log into the Supabase Dashboard, go to the SQL Editor, and paste and run the database schema SQL first.");
    console.error("After running the SQL schema, run this script again to automatically create all users and profiles!");
    process.exit(1);
  }

  console.log("'profiles' table exists! Proceeding with user creation and profile population...\n");

  const usersToCreate = [
    { email: 'admin@demo.com', name: 'HR Admin', role: 'admin', department: 'HR' },
    { email: 'manager@demo.com', name: 'Priya Manager', role: 'manager', department: 'Sales' },
    { email: 'employee@demo.com', name: 'Rahul Employee', role: 'employee', department: 'Sales' }
  ];

  const createdUsers = {};

  // 1. List existing users to avoid duplicates
  const { data: { users: existingUsers }, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) {
    console.error("Error listing existing users:", listError.message);
    process.exit(1);
  }

  for (const target of usersToCreate) {
    const existing = existingUsers.find(u => u.email === target.email);
    if (existing) {
      console.log(`User ${target.email} already exists in Auth (UUID: ${existing.id}).`);
      createdUsers[target.role] = { id: existing.id, ...target };
    } else {
      console.log(`Creating user ${target.email}...`);
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email: target.email,
        password: 'Demo1234!',
        email_confirm: true
      });

      if (createError) {
        console.error(`Error creating user ${target.email}:`, createError.message);
        process.exit(1);
      }

      console.log(`Created user ${target.email} (UUID: ${newUser.user.id}).`);
      createdUsers[target.role] = { id: newUser.user.id, ...target };
    }
  }

  // 2. Insert Profiles
  console.log("\nPopulating profiles table...");
  for (const role of ['admin', 'manager', 'employee']) {
    const user = createdUsers[role];
    const { data: existingProfile, error: profileCheckError } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (existingProfile) {
      console.log(`Profile for ${user.email} already exists.`);
    } else {
      console.log(`Inserting profile for ${user.email}...`);
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department
        });

      if (insertError) {
        console.error(`Error inserting profile for ${user.email}:`, insertError.message);
        process.exit(1);
      }
    }
  }

  // 3. Link employee to manager
  console.log("\nLinking employee to manager...");
  const employeeUser = createdUsers['employee'];
  const managerUser = createdUsers['manager'];

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ manager_id: managerUser.id })
    .eq('id', employeeUser.id);

  if (updateError) {
    console.error("Error linking employee to manager:", updateError.message);
    process.exit(1);
  }

  console.log("Successfully linked Rahul Employee to Priya Manager!");
  console.log("\nSupabase setup is fully complete and verified!");
}

setup().catch(console.error);
