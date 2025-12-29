import { JSONSchema7 } from 'json-schema';

// Simple schema for basic field types
export const simpleSchema: JSONSchema7 = {
  type: 'object',
  title: 'Simple Contact Form',
  description: 'A basic form demonstrating all field types',
  properties: {
    name: {
      type: 'string',
      title: 'Full Name',
      description: 'Enter your full name',
      minLength: 2,
      maxLength: 100
    },
    email: {
      type: 'string',
      title: 'Email Address',
      format: 'email'
    },
    age: {
      type: 'integer',
      title: 'Age',
      minimum: 0,
      maximum: 150
    },
    salary: {
      type: 'number',
      title: 'Annual Salary',
      minimum: 0,
      multipleOf: 0.01
    },
    isEmployed: {
      type: 'boolean',
      title: 'Currently Employed'
    },
    department: {
      type: 'string',
      title: 'Department',
      enum: ['Engineering', 'Marketing', 'Sales', 'HR', 'Finance'],
      default: 'Engineering'
    }
  },
  required: ['name', 'email']
};

// Complex nested schema
export const complexSchema: JSONSchema7 = {
  type: 'object',
  title: 'Employee Registration System',
  description: 'Complex form with nested objects and arrays',
  properties: {
    personalInfo: {
      type: 'object',
      title: 'Personal Information',
      properties: {
        firstName: {
          type: 'string',
          title: 'First Name',
          minLength: 2,
          maxLength: 50
        },
        lastName: {
          type: 'string',
          title: 'Last Name',
          minLength: 2,
          maxLength: 50
        },
        dateOfBirth: {
          type: 'string',
          title: 'Date of Birth',
          format: 'date'
        },
        address: {
          type: 'object',
          title: 'Address',
          properties: {
            street: {
              type: 'string',
              title: 'Street Address'
            },
            city: {
              type: 'string',
              title: 'City'
            },
            state: {
              type: 'string',
              title: 'State/Province'
            },
            zipCode: {
              type: 'string',
              title: 'ZIP/Postal Code',
              pattern: '^[0-9]{5}(-[0-9]{4})?$'
            },
            country: {
              type: 'string',
              title: 'Country',
              enum: ['US', 'CA', 'UK', 'DE', 'FR', 'JP', 'AU'],
              default: 'US'
            }
          },
          required: ['street', 'city', 'country']
        }
      },
      required: ['firstName', 'lastName', 'address']
    },
    employment: {
      type: 'object',
      title: 'Employment Details',
      properties: {
        position: {
          type: 'string',
          title: 'Job Title'
        },
        department: {
          type: 'string',
          title: 'Department',
          enum: ['Engineering', 'Marketing', 'Sales', 'HR', 'Finance', 'Operations']
        },
        startDate: {
          type: 'string',
          title: 'Start Date',
          format: 'date'
        },
        salary: {
          type: 'number',
          title: 'Annual Salary',
          minimum: 30000,
          maximum: 500000
        },
        isFullTime: {
          type: 'boolean',
          title: 'Full-time Employee',
          default: true
        }
      },
      required: ['position', 'department', 'startDate']
    },
    skills: {
      type: 'array',
      title: 'Technical Skills',
      description: 'List your technical skills',
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            title: 'Skill Name'
          },
          level: {
            type: 'string',
            title: 'Proficiency Level',
            enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert']
          },
          yearsOfExperience: {
            type: 'integer',
            title: 'Years of Experience',
            minimum: 0,
            maximum: 50
          }
        },
        required: ['name', 'level']
      },
      minItems: 1,
      maxItems: 10
    },
    references: {
      type: 'array',
      title: 'Professional References',
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            title: 'Reference Name'
          },
          company: {
            type: 'string',
            title: 'Company'
          },
          position: {
            type: 'string',
            title: 'Position'
          },
          email: {
            type: 'string',
            title: 'Email',
            format: 'email'
          },
          phone: {
            type: 'string',
            title: 'Phone Number',
            pattern: '^[+]?[1-9]?[0-9]{7,15}$'
          }
        },
        required: ['name', 'email']
      },
      maxItems: 5
    },
    preferences: {
      type: 'object',
      title: 'Work Preferences',
      properties: {
        remoteWork: {
          type: 'boolean',
          title: 'Open to Remote Work'
        },
        travelWillingness: {
          type: 'string',
          title: 'Travel Willingness',
          enum: ['None', 'Occasional', 'Frequent', 'Extensive']
        },
        workingHours: {
          type: 'array',
          title: 'Preferred Working Hours',
          items: {
            type: 'string',
            enum: ['Morning', 'Afternoon', 'Evening', 'Night']
          },
          uniqueItems: true
        }
      }
    }
  },
  required: ['personalInfo', 'employment', 'skills']
};

// Array-focused schema
export const arraySchema: JSONSchema7 = {
  type: 'object',
  title: 'Project Management Form',
  description: 'Demonstrates various array field types',
  properties: {
    projectName: {
      type: 'string',
      title: 'Project Name',
      minLength: 3
    },
    tags: {
      type: 'array',
      title: 'Project Tags',
      description: 'Simple string array',
      items: {
        type: 'string',
        title: 'Tag'
      },
      maxItems: 10
    },
    milestones: {
      type: 'array',
      title: 'Project Milestones',
      description: 'Array of objects with dates',
      items: {
        type: 'object',
        properties: {
          title: {
            type: 'string',
            title: 'Milestone Title'
          },
          description: {
            type: 'string',
            title: 'Description'
          },
          dueDate: {
            type: 'string',
            title: 'Due Date',
            format: 'date'
          },
          completed: {
            type: 'boolean',
            title: 'Completed',
            default: false
          }
        },
        required: ['title', 'dueDate']
      },
      minItems: 1
    },
    teamMembers: {
      type: 'array',
      title: 'Team Members',
      description: 'Nested objects in array',
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            title: 'Member Name'
          },
          role: {
            type: 'string',
            title: 'Role',
            enum: ['Developer', 'Designer', 'Manager', 'QA', 'DevOps']
          },
          email: {
            type: 'string',
            title: 'Email',
            format: 'email'
          },
          skills: {
            type: 'array',
            title: 'Skills',
            items: {
              type: 'string'
            }
          }
        },
        required: ['name', 'role', 'email']
      }
    }
  },
  required: ['projectName', 'milestones']
};

// Validation-heavy schema
export const validationSchema: JSONSchema7 = {
  type: 'object',
  title: 'Advanced Validation Demo',
  description: 'Demonstrates various validation constraints',
  properties: {
    username: {
      type: 'string',
      title: 'Username',
      description: 'Must be 3-20 characters, alphanumeric and underscores only',
      minLength: 3,
      maxLength: 20,
      pattern: '^[a-zA-Z0-9_]+$'
    },
    password: {
      type: 'string',
      title: 'Password',
      description: 'Must contain uppercase, lowercase, number, and special character',
      minLength: 8,
      pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]'
    },
    confirmPassword: {
      type: 'string',
      title: 'Confirm Password',
      description: 'Must match the password field'
    },
    website: {
      type: 'string',
      title: 'Website URL',
      format: 'uri',
      pattern: '^https?://'
    },
    phoneNumber: {
      type: 'string',
      title: 'Phone Number',
      description: 'Format: +1-234-567-8900',
      pattern: '^\\+?[1-9]\\d{1,14}$'
    },
    creditScore: {
      type: 'integer',
      title: 'Credit Score',
      minimum: 300,
      maximum: 850
    },
    income: {
      type: 'number',
      title: 'Annual Income',
      minimum: 0,
      multipleOf: 100
    },
    birthYear: {
      type: 'integer',
      title: 'Birth Year',
      minimum: 1900,
      maximum: 2024
    }
  },
  required: ['username', 'password', 'confirmPassword']
};

// Comprehensive field demonstration schema
export const allFieldsSchema: JSONSchema7 = {
  type: 'object',
  title: 'All Field Types Demo',
  description: 'A simple demonstration of every supported field type',
  properties: {
    // String fields
    textField: {
      type: 'string',
      title: 'Text Field',
      description: 'Basic text input'
    },
    emailField: {
      type: 'string',
      title: 'Email Field',
      format: 'email',
      description: 'Email validation'
    },
    passwordField: {
      type: 'string',
      title: 'Password Field',
      description: 'Password input (if supported)'
    },
    textareaField: {
      type: 'string',
      title: 'Textarea Field',
      description: 'Multi-line text input',
      maxLength: 500
    },
    
    // Number fields
    integerField: {
      type: 'integer',
      title: 'Integer Field',
      description: 'Whole numbers only',
      minimum: 0,
      maximum: 100
    },
    numberField: {
      type: 'number',
      title: 'Number Field',
      description: 'Decimal numbers allowed',
      minimum: 0,
      maximum: 999.99,
      multipleOf: 0.01
    },
    
    // Boolean field
    booleanField: {
      type: 'boolean',
      title: 'Boolean Field',
      description: 'Checkbox input'
    },
    
    // Enum/Select fields
    selectField: {
      type: 'string',
      title: 'Select Field',
      description: 'Dropdown selection',
      enum: ['Option 1', 'Option 2', 'Option 3', 'Option 4'],
      default: 'Option 1'
    },
    
    // Date field
    dateField: {
      type: 'string',
      title: 'Date Field',
      format: 'date',
      description: 'Date picker input'
    },
    
    // Array fields
    stringArray: {
      type: 'array',
      title: 'String Array',
      description: 'List of text items',
      items: {
        type: 'string',
        title: 'Item'
      },
      maxItems: 5
    },
    
    // Object field
    objectField: {
      type: 'object',
      title: 'Object Field',
      description: 'Nested object with sub-fields',
      properties: {
        subText: {
          type: 'string',
          title: 'Sub Text Field'
        },
        subNumber: {
          type: 'number',
          title: 'Sub Number Field',
          minimum: 0
        },
        subBoolean: {
          type: 'boolean',
          title: 'Sub Boolean Field'
        }
      }
    },
    
    // Array of objects
    objectArray: {
      type: 'array',
      title: 'Object Array',
      description: 'List of structured items',
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            title: 'Name'
          },
          value: {
            type: 'number',
            title: 'Value',
            minimum: 0
          },
          active: {
            type: 'boolean',
            title: 'Active'
          }
        },
        required: ['name']
      },
      maxItems: 3
    }
  },
  required: ['textField', 'emailField', 'booleanField']
};

export const allSchemas = {
  allFields: allFieldsSchema,
  simple: simpleSchema,
  complex: complexSchema,
  arrays: arraySchema,
  validation: validationSchema
};

export type SchemaKey = keyof typeof allSchemas;