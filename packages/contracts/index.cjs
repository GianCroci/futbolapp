exports.FORMATION_STATUSES = ['DRAFT', 'PLANNED', 'PLAYED'];
exports.FIELD_ITEM_TYPES = ['cone', 'ball', 'arrow', 'player'];
exports.MAX_QUESTION_LENGTH = 1000;
exports.MAX_HISTORY_ITEMS = 10;
exports.MAX_HISTORY_CONTENT_LENGTH = 12000;
exports.isFieldItems = function (items) {
  if (!Array.isArray(items) || items.length > 300) return false;
  const ids = new Set();
  return items.every((item) => {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof item.id !== 'string' ||
      !item.id ||
      ids.has(item.id)
    )
      return false;
    ids.add(item.id);
    return (
      exports.FIELD_ITEM_TYPES.includes(item.type) &&
      ['x', 'y'].every(
        (k) =>
          typeof item[k] === 'number' && Number.isFinite(item[k]) && item[k] >= 0 && item[k] <= 100,
      ) &&
      typeof item.rotation === 'number' &&
      Number.isFinite(item.rotation) &&
      (item.label == null || (typeof item.label === 'string' && item.label.length <= 100)) &&
      (item.scale == null ||
        (Number.isFinite(item.scale) && item.scale >= 0.4 && item.scale <= 3)) &&
      (item.length == null ||
        (Number.isFinite(item.length) && item.length >= 3 && item.length <= 60))
    );
  });
};
exports.ACCOUNT_PLANS = Object.freeze({
  FREE: Object.freeze({ name: 'Gratis', teamLimit: 1 }),
  SILVER: Object.freeze({ name: 'Silver', teamLimit: 3 }),
  GOLD: Object.freeze({ name: 'Gold', teamLimit: 5 }),
});
