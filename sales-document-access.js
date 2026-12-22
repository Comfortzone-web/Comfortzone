const clean = value => String(value ?? '').trim();

function activeSalesPeople(users = []) {
  return users.filter(user => user.active !== false && ['admin', 'staff'].includes(clean(user.role).toLowerCase()))
    .map(({ id, name, role }) => ({ id, name, role }));
}

function sharedSalesAccess(record, user) {
  return !!record && !!user && (record.ownerId === user.id
    || record.sharedSalesRecord === true && record.createdById === user.id);
}

function assignSalesDocument(input, existing, user, users, kind = 'quotation') {
  const people = activeSalesPeople(users);
  const isCosting = kind === 'costing';
  const nameKey = isCosting ? 'salesPerson' : 'salesperson';
  const name = clean(input[nameKey]);
  const explicitId = isCosting ? (input.salesPersonId ?? input.ownerId) : (input.ownerId ?? input.salesPersonId);
  const requestedId = clean(explicitId);
  const previousId = clean(existing?.salesPersonId || existing?.ownerId);
  const previousName = clean(existing?.[nameKey]);
  let selected;
  if (requestedId) selected = people.find(person => person.id === requestedId);
  else if (name) selected = people.find(person => clean(person.name).toLowerCase() === name.toLowerCase());
  else if (explicitId === undefined) selected = people.find(person => person.id === (previousId || user.id));

  // Keep an existing inactive assignee until the user chooses a replacement.
  const unchanged = !!existing && ((requestedId && requestedId === previousId) || (!requestedId && name === previousName));
  if (!selected && unchanged) selected = { id: previousId, name: previousName };
  // Administrators can continue to enter external salesperson names on quotations.
  if (!selected && clean(user.role).toLowerCase() === 'admin' && !isCosting && !requestedId && name) selected = { id: '', name };
  if (!selected) throw Object.assign(Error('Select an active sales person.'), { status: 400 });

  // Creator metadata is authoritative; never accept it from a submitted draft.
  const createdById = existing ? clean(existing.createdById || existing.ownerId) : user.id;
  const createdByName = existing
    ? clean(existing.createdByName || (isCosting && existing.ownerId ? existing.salesPerson : ''))
    : clean(user.name);
  return {
    ownerId: selected.id, salesPersonId: selected.id, [nameKey]: selected.name,
    createdById, createdByName, sharedSalesRecord: true
  };
}

module.exports = { activeSalesPeople, sharedSalesAccess, assignSalesDocument };
