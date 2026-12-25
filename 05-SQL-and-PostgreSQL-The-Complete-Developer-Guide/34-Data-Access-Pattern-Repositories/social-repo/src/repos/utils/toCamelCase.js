export const toCamelCase = (rows) => {
  return rows.map((row) => {
    const replaced = {};

    for (let key in row) {
      const CamelCase = key.replace(/([-_][a-z])/gi, ($1) =>
        $1.toUpperCase().replace("_", ""),
      );
      replaced[CamelCase] = row[key];
    }
    return replaced;
  });
};
