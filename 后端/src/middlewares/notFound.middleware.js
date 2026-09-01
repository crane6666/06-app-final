function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    data: null,
    message: `路由不存在: ${req.method} ${req.originalUrl}`,
    error: { code: 'ROUTE_NOT_FOUND' },
  });
}

module.exports = { notFoundHandler };
