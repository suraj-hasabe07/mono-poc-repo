/* eslint-disable no-unused-vars */
const Service = require('./Service');

/**
* Authenticate user and generate JWT token
* Processes user credentials and returns a JWT token with role claims
*
* loginRequest LoginRequest 
* returns LoginResponse
* */
const login = ({ loginRequest }) => new Promise(
  async (resolve, reject) => {
    try {
      resolve(Service.successResponse({
        loginRequest,
      }));
    } catch (e) {
      reject(Service.rejectResponse(
        e.message || 'Invalid input',
        e.status || 405,
      ));
    }
  },
);

module.exports = {
  login,
};
