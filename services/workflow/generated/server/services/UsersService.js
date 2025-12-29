/* eslint-disable no-unused-vars */
const Service = require('./Service');

/**
* Get users list (ADMIN only)
* Protected endpoint that requires ADMIN role access
*
* returns UsersResponse
* */
const getUsers = () => new Promise(
  async (resolve, reject) => {
    try {
      resolve(Service.successResponse({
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
  getUsers,
};
