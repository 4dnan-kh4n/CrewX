import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('volunteer forms keep profiles private, prevent duplicates and delete photos with data', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create schema auth; create schema private;
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function public.is_site_admin() returns boolean language sql stable security definer as $$ select auth.uid() = '00000000-0000-0000-0000-000000000001'::uuid $$;
      grant execute on function public.is_site_admin() to authenticated;
    `);
    await db.exec(await readFile(new URL('../supabase/volunteer-forms.sql', import.meta.url), 'utf8'));
    const formId = '00000000-0000-0000-0000-000000000100';
    const questions = [{id:'role',label:'Preferred role',type:'choice',required:true,options:['Entry','Stage']}];
    await db.exec("set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false)");
    await db.query('insert into public.volunteer_forms(id,title,status,questions) values ($1,$2,$3,$4::jsonb)',[formId,'Concert','open',JSON.stringify(questions)]);
    await db.exec("reset role; set role anon; select set_config('request.jwt.claim.sub','',false)");
    const visible = await db.query('select public.get_volunteer_form($1) as form',[formId]);
    assert.equal(visible.rows[0].form.title,'Concert');
    await assert.rejects(db.query('select * from public.volunteer_submissions'), /permission denied/i);
    await assert.rejects(db.query('select public.get_volunteer_photo($1)',[formId]), /permission denied/i);
    const photo = Buffer.from('ffd8ff' + '00'.repeat(120),'hex').toString('base64');
    const submit = (email,phone,answers={role:'Stage'}) => db.query('select public.submit_volunteer_form($1,$2,$3,$4,$5,$6::jsonb,$7)',[formId,'Volunteer',email,phone,photo,JSON.stringify(answers),true]);
    await submit('Person@Example.com','+91 98765 43210');
    await assert.rejects(submit('person@example.com','9876543211'), /DUPLICATE_REGISTRATION/);
    await assert.rejects(submit('another@example.com','09876543210'), /DUPLICATE_REGISTRATION/);
    await assert.rejects(submit('third@example.com','9876543212',{}), /REQUIRED_ANSWER/);
    await assert.rejects(submit('third@example.com','9876543212',{role:'Unknown'}), /INVALID_ANSWERS/);
    await db.exec("reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false)");
    const forbidden = await db.query('select * from public.volunteer_submissions');
    assert.equal(forbidden.rows.length,0);
    await assert.rejects(db.query('select public.get_volunteer_photo($1)',[formId]), /NOT_AUTHORIZED/);
    await assert.rejects(db.query("insert into public.volunteer_forms(title) values ('Unauthorized')"), /row-level security/i);
    await db.exec("reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false)");
    const rows = await db.query('select id,email,phone from public.volunteer_submissions where form_id=$1',[formId]);
    assert.equal(rows.rows.length,1);
    assert.equal(rows.rows[0].email,'person@example.com');
    assert.equal(rows.rows[0].phone,'9876543210');
    const image = await db.query('select public.get_volunteer_photo($1) as photo',[rows.rows[0].id]);
    assert.equal(image.rows[0].photo.replace(/\s/g,''),photo);
    await db.query('delete from public.volunteer_submissions where id=$1',[rows.rows[0].id]);
    const deleted = await db.query('select public.get_volunteer_photo($1) as photo',[rows.rows[0].id]);
    assert.equal(deleted.rows[0].photo,null);
    await db.query("update public.volunteer_forms set status='closed' where id=$1",[formId]);
    await db.exec("reset role; set role anon; select set_config('request.jwt.claim.sub','',false)");
    await assert.rejects(submit('person@example.com','9876543210'), /FORM_CLOSED/);
  } finally { await db.close(); }
});
