-- Maxxe builds and changes websites inside the chat: a card in a message moves from
-- "building" to "done" (or "undone"), and a creation chat moves to the new website's thread.
create policy employee_chats_update on public.employee_chats for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
