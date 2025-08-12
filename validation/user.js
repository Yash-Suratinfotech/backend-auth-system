const Joi = require("joi");

const userValidation = {
  updateProfile: {
    body: Joi.object({
      firstName: Joi.string().min(2).max(50).optional(),
      lastName: Joi.string().min(2).max(50).optional(),
    }),
  },

  getUsers: {
    query: Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(10),
      search: Joi.string().allow("").optional(),
    }),
  },

  deleteAccount: {
    body: Joi.object({
      password: Joi.string().required(),
      confirmation: Joi.string().valid("DELETE").required().messages({
        "any.only": "Please type DELETE to confirm account deletion",
      }),
    }),
  },
};

module.exports = { userValidation };
