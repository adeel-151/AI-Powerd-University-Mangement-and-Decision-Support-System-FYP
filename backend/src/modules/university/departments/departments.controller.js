const DepartmentsService = require('./departments.service');
const ApiResponse = require('../../../utils/api-response');
const asyncHandler = require('../../../utils/async-handler');
const { StatusCodes } = require('http-status-codes');

class DepartmentsController {
  static getDepartments = asyncHandler(async (req, res) => {
    const departments = await DepartmentsService.getAllDepartments(req.query);
    return ApiResponse.success(res, departments, StatusCodes.OK);
  });

  static getDepartmentById = asyncHandler(async (req, res) => {
    const department = await DepartmentsService.getDepartmentById(req.params.id);
    return ApiResponse.success(res, department, StatusCodes.OK);
  });

  static createDepartment = asyncHandler(async (req, res) => {
    const department = await DepartmentsService.createDepartment(req.body, req.user?.id, req);
    return ApiResponse.success(res, department, StatusCodes.CREATED);
  });

  static updateDepartment = asyncHandler(async (req, res) => {
    const department = await DepartmentsService.updateDepartment(req.params.id, req.body, req.user?.id, req);
    return ApiResponse.success(res, department, StatusCodes.OK);
  });

  static deleteDepartment = asyncHandler(async (req, res) => {
    const result = await DepartmentsService.deleteDepartment(req.params.id, req.user?.id, req);
    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  static getDepartmentTelemetry = asyncHandler(async (req, res) => {
    const telemetry = await DepartmentsService.getDepartmentTelemetry(req.params.id);
    return ApiResponse.success(res, telemetry, StatusCodes.OK);
  });
}

module.exports = DepartmentsController;
