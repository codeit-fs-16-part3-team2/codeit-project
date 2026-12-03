const GRADES = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY'];

const GENRES = [
  '앨범',
  '특전',
  '팬싸',
  '시즌그리팅',
  '팬미팅',
  '콘서트',
  'MD',
  '콜라보',
  '팬클럽',
  '기타',
];

const MIN_PRICE = 0;
const MAX_PRICE = 10000;
const MAX_WANTED_DESCRIPTION_LENGTH = 200;

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MIN_PAGE_SIZE = 1;
const MAX_PAGE_SIZE = 50;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

module.exports = {
  GRADES,
  GENRES,
  MIN_PRICE,
  MAX_PRICE,
  MAX_WANTED_DESCRIPTION_LENGTH,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MIN_PAGE_SIZE,
  MAX_PAGE_SIZE,
  UUID_REGEX,
};
