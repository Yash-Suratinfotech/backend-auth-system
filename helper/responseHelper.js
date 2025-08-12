const createResponse = (message, data = null) => {
  return {
    status:200,
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };
};

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.status = statusCode;
  return {
    status:400,
    success: false,
    message,
    timestamp: new Date().toISOString(),
  };
};

const createPaginatedResponse = (message, data, pagination) => {
  return {
    status: 200,
    success: true,
    message,
    data,
    pagination,
    timestamp: new Date().toISOString(),
  };
};

module.exports = {
  createResponse,
  createError,
  createPaginatedResponse,
};
