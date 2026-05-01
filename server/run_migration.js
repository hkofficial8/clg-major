// Use Supabase Management API to run SQL
// The management API uses a different auth - let's check if we can 
// use an alternative approach: creating a Postgres function via supabase-js,
// then calling it.

const { createClient } = require('@supabase/supabase-js');

const sb = createClient(
  'https://asctrhlvyfqthwrhlbio.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzY3RyaGx2eWZxdGh3cmhsYmlvIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NTI0MDIzMSwiZXhwIjoyMDkwODE2MjMxfQ.AJmfNWVHoCr9ZkWxoU6zNFhnGkva8NVqjbY8m5VDedg',
  { db: { schema: 'public' } }
);

async function main() {
  const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzY3RyaGx2eWZxdGh3cmhsYmlvIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NTI0MDIzMSwiZXhwIjoyMDkwODE2MjMxfQ.AJmfNWVHoCr9ZkWxoU6zNFhnGkva8NVqjbY8m5VDedg';

  // Step 1: Create a helper function that can run arbitrary SQL
  // (this itself uses RPC, but we can create the function via REST)
  console.log('Creating exec_ddl function...');
  const createFnRes = await fetch(
    'https://asctrhlvyfqthwrhlbio.supabase.co/rest/v1/rpc/exec_ddl',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({ ddl: 'SELECT 1' }),
    }
  );
  console.log('exec_ddl check:', createFnRes.status, await createFnRes.text());

  // Alternative: Use the Supabase SQL API endpoint
  // https://supabase.com/docs/reference/api/sql
  console.log('\nTrying /sql endpoint...');
  const sqlRes = await fetch(
    'https://asctrhlvyfqthwrhlbio.supabase.co/sql',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        query: `ALTER TABLE public.recurring_transactions ADD COLUMN IF NOT EXISTS account_id uuid REFERENCES public.bank_accounts (id) ON DELETE SET NULL;`,
      }),
    }
  );
  const sqlText = await sqlRes.text();
  console.log('/sql result:', sqlRes.status, sqlText.slice(0, 500));

  // Alternative: Use pg_net or any built-in extension
  console.log('\nTrying /rest/v1/ direct approach...');
  
  // Let's check what functions exist 
  const fnRes = await fetch(
    'https://asctrhlvyfqthwrhlbio.supabase.co/rest/v1/',
    {
      method: 'GET',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    }
  );
  console.log('REST root:', fnRes.status);
}

main().catch(console.error);
