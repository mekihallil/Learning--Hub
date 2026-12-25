const pg = require('pg');

const pool = new pg.Pool({
  host: 'localhost',
  port: 5433,
  database: 'socialnetwork',
  user: 'postgres',
  password: 'susa',
});

pool
  .query(
    `
  UPDATE posts
  SET loc = POINT(lng, lat)
  WHERE loc IS NULL;
`
  )
  .then(() => {
    console.log('Update complete');
    pool.end();
  })
  .catch((err) => console.error(err.message));