const Joi = require("joi");

const authValidation = {
  register: {
    body: Joi.object({
      email: Joi.string().email().required().messages({
        "string.email": "Please provide a valid email",
        "any.required": "Email is required",
      }),
      password: Joi.string()
        .min(8)
        .required()
        .pattern(
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/
        )
        .messages({
          "string.min": "Password must be at least 8 characters",
          "string.pattern.base":
            "Password must contain uppercase, lowercase, number and special character",
          "any.required": "Password is required",
        }),
      confirmPassword: Joi.string()
        .valid(Joi.ref("password"))
        .required()
        .messages({
          "any.only": "Passwords do not match",
          "any.required": "Please confirm your password",
        }),
      firstName: Joi.string().min(2).max(50).optional(),
      lastName: Joi.string().min(2).max(50).optional(),
    }),
  },

  login: {
    body: Joi.object({
      email: Joi.string().email().required().messages({
        "string.email": "Please provide a valid email",
        "any.required": "Email is required",
      }),
      password: Joi.string().required(),
    }),
  },

  forgotPassword: {
    body: Joi.object({
      email: Joi.string().email().required(),
    }),
  },

  resetPassword: {
    body: Joi.object({
      token: Joi.string().required(),
      newPassword: Joi.string()
        .min(8)
        .required()
        .pattern(
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/
        ),
      confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required(),
    }),
  },

  changePassword: {
    body: Joi.object({
      oldPassword: Joi.string().required(),
      newPassword: Joi.string()
        .min(8)
        .required()
        .pattern(
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/
        ),
      confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required(),
    }),
  },

  refreshToken: {
    body: Joi.object({
      refreshToken: Joi.string().required(),
    }),
  },

  verifyEmail: {
    params: Joi.object({
      token: Joi.string().required(),
    }),
  },
};

// Validation middleware
const validate = (schema) => {
  return (req, res, next) => {
    const validSchema = {};

    ["params", "query", "body"].forEach((key) => {
      if (schema[key]) {
        validSchema[key] = req[key];
      }
    });

    const { error } = Joi.compile(schema)
      .prefs({ errors: { label: "key" } })
      .validate(validSchema);

    if (error) {
      const errorMessage = error.details
        .map((details) => details.message)
        .join(", ");

      return res.status(400).json({
        status: 400,
        success: false,
        message: errorMessage,
      });
    }

    next();
  };
};

module.exports = { authValidation, validate };
