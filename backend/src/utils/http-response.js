function success(res, data, status = 200) {
  return res.status(status).json({ data });
}

function failure(res, code, message, status) {
  return res.status(status).json({
    error: {
      code,
      message,
    },
  });
}

module.exports = { success, failure };
