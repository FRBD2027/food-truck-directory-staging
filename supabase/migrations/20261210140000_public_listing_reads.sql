-- Let the public directory read published listings with the publishable key.
-- Preview does not have the server secret key. This does not change listing text.
-- Row security still hides pending and rejected rows from anonymous visitors.

grant select on table public.listings to anon;
