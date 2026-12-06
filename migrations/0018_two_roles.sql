-- Two platform roles: «مسؤول» (admin) and «مستخدم (اطّلاع)» (viewer).
-- Owner decision, 2026-12-06 (naf-ui v2.41.0, naf-terms.md «أوراق العمل»): the
-- station gives writing to admins alone, so «محرّر» (editor) could only read and
-- is folded into viewer. Nothing is deleted; the CHECK on members.role still
-- accepts the old value, and the code reads any non-admin role as viewer.
UPDATE members SET role = 'viewer' WHERE role = 'editor';
