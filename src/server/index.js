/**
 * node + express
 * 1. 启动 node 服务
 *  1. app = express()
 *  2. 创建路由 app.get('路由地址',handle) app.post('路由地址',handle)
 *  3. app.listen(port)
*/
// 如果需要拿到 .env 文件里面的变量，需要 dotenv
import "dotenv/config";
import express from 'express';
import path from 'path';
import { listScenarios } from '../scenarios/registry.js';
import { asyncRoute } from './async-route.js';

import { runScenarioForHttp, opneSse, streamScenarioForHttp } from './http-utls.js';

export const createExpresApp = () => {
  const app = express();
  app.use(express.json({ limit: "10mb" }));
  // 路由
  // app.get('/api/scenarios',(req, res) => {
  //   // req : 拿到前端发送的数据
  //   // res:  处理返回前端数据
  //   res.json(listScenarios())
  // });
  app.get(
    '/api/scenarios',
    asyncRoute(async (req, res) => {
      res.json(listScenarios())
    })
  )

  // 通过前端传递的 id 去调用对应的demo的 run 函数
  // 配置一个路由就能满足条件
  // app.post('/api/scenarios/:id/run', async (req, res) => {
  //   console.log(req.params,'params')
  // })

  app.post(
    '/api/scenarios/:id/run',
    asyncRoute(async (req, res) => {
      res.json(await runScenarioForHttp(req.params.id, req.body ?? {}))
    })
  )

  // 流式
  app.post(
    '/api/scenarios/:id/stream',
    asyncRoute(async (req, res) => {
      /**
       * 1. 流式返回数据的请求，需要特殊设置
       * 2. 一段一段返回，也需要一段一段给前端
      */
      // res.write: 返回数据
      // res.end(): 结束
      try {
        // 设置请求头
        opneSse(res);
        for await (const chunk of await streamScenarioForHttp(req.params.id, req.body ?? {})) {
          res.write(chunk);
        }
        res.end();
      } catch (error) {
        res.write(`\n[ERROR] ${error.message ?? "server error"}`);
        res.end()
      }
    })
  )


  // 报错处理
  app.use((error, req, res) => {
    res.status(404).json({
      ok: false,
      error: error.message,
      message: "Route not found"
    })
    res.status(500).json({
      ok: false,
      error: error.message,
      message: "服务器错误"
    })
  })

  

  return app;
}

const port = Number(process.env.PORT ?? 3000);
createExpresApp().listen(port,() => {
  console.log(`Express demo Server Listening on http://lcoalhost:${port}`)
})

