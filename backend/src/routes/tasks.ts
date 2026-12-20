import { NextFunction, Response, Router } from 'express';
import mongoose, { FilterQuery, SortOrder } from 'mongoose';
import { ITask, Task } from '../models/Task';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.use(requireAuth);

function parseDueDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  if (typeof value !== 'string' && !(value instanceof Date)) {
    throw new AppError(400, 'dueDate must be a valid ISO date string or null.', 'VALIDATION_ERROR');
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, 'dueDate is not a valid date.', 'VALIDATION_ERROR');
  }
  return parsed;
}

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';
    const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'created_desc';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const filter: FilterQuery<ITask> = {
      userId: new mongoose.Types.ObjectId(req.userId),
    };

    if (status === 'active') {
      filter.isCompleted = false;
    } else if (status === 'completed') {
      filter.isCompleted = true;
    } else if (status !== 'all') {
      throw new AppError(400, 'Invalid status filter. Use all, active, or completed.', 'VALIDATION_ERROR');
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const sortMap: Record<string, Record<string, SortOrder>> = {
      created_desc: { createdAt: -1 },
      created_asc: { createdAt: 1 },
      dueDate_asc: { dueDate: 1, createdAt: -1 },
      dueDate_desc: { dueDate: -1, createdAt: -1 },
    };

    const sort = sortMap[sortParam] ?? sortMap.created_desc;
    const tasks = await Task.find(filter).sort(sort);

    res.status(200).json({ tasks: tasks.map((task) => task.toJSON()) });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { title, description, dueDate } = req.body ?? {};

    if (typeof title !== 'string' || !title.trim()) {
      throw new AppError(400, 'Task title is required.', 'VALIDATION_ERROR');
    }

    if (description !== undefined && typeof description !== 'string') {
      throw new AppError(400, 'Description must be a string.', 'VALIDATION_ERROR');
    }

    const parsedDueDate = parseDueDate(dueDate);

    const task = await Task.create({
      userId: new mongoose.Types.ObjectId(req.userId),
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      dueDate: parsedDueDate,
      isCompleted: false,
    });

    res.status(201).json({ task: task.toJSON() });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'Invalid task ID format.', 'INVALID_ID');
    }

    const { title, description, dueDate, isCompleted } = req.body ?? {};
    const updates: Partial<Pick<ITask, 'title' | 'description' | 'dueDate' | 'isCompleted'>> = {};

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        throw new AppError(400, 'Task title cannot be empty.', 'VALIDATION_ERROR');
      }
      updates.title = title.trim();
    }

    if (description !== undefined) {
      if (typeof description !== 'string') {
        throw new AppError(400, 'Description must be a string.', 'VALIDATION_ERROR');
      }
      updates.description = description.trim();
    }

    if (dueDate !== undefined) {
      updates.dueDate = parseDueDate(dueDate);
    }

    if (isCompleted !== undefined) {
      if (typeof isCompleted !== 'boolean') {
        throw new AppError(400, 'isCompleted must be a boolean.', 'VALIDATION_ERROR');
      }
      updates.isCompleted = isCompleted;
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError(400, 'No valid update fields were provided.', 'VALIDATION_ERROR');
    }

    const task = await Task.findOneAndUpdate(
      { _id: id, userId: new mongoose.Types.ObjectId(req.userId) },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!task) {
      throw new AppError(404, 'Task not found.', 'NOT_FOUND');
    }

    res.status(200).json({ task: task.toJSON() });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'Invalid task ID format.', 'INVALID_ID');
    }

    const deleted = await Task.findOneAndDelete({
      _id: id,
      userId: new mongoose.Types.ObjectId(req.userId),
    });

    if (!deleted) {
      throw new AppError(404, 'Task not found.', 'NOT_FOUND');
    }

    res.status(200).json({
      message: 'Task deleted.',
      id: String(deleted._id),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
