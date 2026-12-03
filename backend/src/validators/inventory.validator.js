const { z } = require('zod');
const {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} = require('../constants/photo-card.constants');
const { optionalPositiveIntQuery } = require('./query.validator');

// ISS-BE-03(P0) 범위: page, pageSize 기본 페이지네이션만 허용한다.
// 검색(q), grade·genre 필터, newest·oldest 정렬은 후속 P1 이슈(ISS-BE-08)에서 확장한다.
const listInventoryQuerySchema = z.object({
  page: optionalPositiveIntQuery(DEFAULT_PAGE),
  pageSize: optionalPositiveIntQuery(DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
});

module.exports = { listInventoryQuerySchema };
