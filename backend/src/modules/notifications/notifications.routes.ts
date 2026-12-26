import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { authenticate } from '../../middleware/authenticate.js'
import { validate } from '../../middleware/validate.js'
import * as notificationService from '../../services/notification.service.js'
import { asyncHandler } from '../../utils/async-handler.js'

const notificationParamsSchema = z.object({
  id: z.string().min(1),
})

export const notificationsRouter = Router()

notificationsRouter.use(authenticate)

notificationsRouter.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const notifications = await notificationService.listUserNotifications(req.user!.id)
    res.status(200).json({ notifications })
  }),
)

notificationsRouter.patch(
  '/read-all',
  asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationService.markAllNotificationsRead(req.user!.id)
    res.status(200).json(result)
  }),
)

notificationsRouter.patch(
  '/:id/read',
  validate({ params: notificationParamsSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const notification = await notificationService.markNotificationRead(
      req.user!.id,
      String(req.params.id),
    )
    res.status(200).json({ notification })
  }),
)
