import { json } from '../../../lib/auth.js';
import { handler } from '../../../lib/handler.js';
import { getCategories, OTHER } from '../../../lib/categories.js';
export const dynamic = 'force-dynamic';
// Public: Industry Partner business categories (for the partner form and the Member Benefits filters).
export const GET = handler(async () => json({ categories: await getCategories(), other: OTHER }));
