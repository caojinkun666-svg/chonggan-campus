System.register("chunks:///_virtual/Game.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './Tiles.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, _extends, cclegacy, counts, isWin, makeWall, chiOptions;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _extends = module.extends;
    }, function (module) {
      cclegacy = module.cclegacy;
    }, function (module) {
      counts = module.counts;
      isWin = module.isWin;
      makeWall = module.makeWall;
      chiOptions = module.chiOptions;
    }],
    execute: function () {
      cclegacy._RF.push({}, "53912PLeRQmKI4vjoqhVHc9", "Game", undefined);
      /** 权威状态机：所有动作只在房主执行，客户端只能发送意图。 */
      var Game = exports('Game', /*#__PURE__*/function () {
        function Game(random, now) {
          if (random === void 0) {
            random = Math.random;
          }
          if (now === void 0) {
            now = Date.now;
          }
          this.players = Array.from({
            length: 4
          }, function () {
            return {
              hand: [],
              melds: [],
              river: []
            };
          });
          this.wall = void 0;
          this.turn = 0;
          this.phase = 'discard';
          this.deadline = 0;
          this.revision = 0;
          this.pending = void 0;
          this.result = void 0;
          this.drawn = true;
          this.now = now;
          this.wall = makeWall(random);
          for (var n = 0; n < 13; n++) {
            for (var _iterator = _createForOfIteratorHelperLoose(this.players), _step; !(_step = _iterator()).done;) {
              var p = _step.value;
              p.hand.push(this.wall.pop());
            }
          }
          this.players[0].hand.push(this.wall.pop());
          this.sort();
          this.timer(20);
        }
        var _proto = Game.prototype;
        _proto.sort = function sort() {
          this.players.forEach(function (p) {
            return p.hand.sort(function (a, b) {
              return a - b;
            });
          });
        };
        _proto.timer = function timer(seconds) {
          this.deadline = this.now() + seconds * 1000;
        };
        _proto.remove = function remove(seat, tiles) {
          for (var _iterator2 = _createForOfIteratorHelperLoose(tiles), _step2; !(_step2 = _iterator2()).done;) {
            var t = _step2.value;
            var i = this.players[seat].hand.indexOf(t);
            if (i < 0) throw Error('手牌不足');
            this.players[seat].hand.splice(i, 1);
          }
        };
        _proto.actions = function actions(seat) {
          if (this.phase === 'claim') return this.pending.replies[seat] ? [] : this.pending.options[seat] || [];
          if (this.phase !== 'discard' || this.turn !== seat) return [];
          var p = this.players[seat],
            c = counts(p.hand);
          // Creator 的宽松展开转换会把 Set 当成单个值；显式转换保证原生/浏览器房主一致。
          var a = Array.from(new Set(p.hand)).map(function (tile) {
            return {
              kind: 'discard',
              tile: tile
            };
          });
          if (this.drawn && isWin(p.hand, p.melds.length)) a.push({
            kind: 'hu'
          });
          if (this.drawn && this.wall.length) {
            c.forEach(function (n, tile) {
              if (n === 4) a.push({
                kind: 'anGang',
                tile: tile
              });
            });
            p.melds.forEach(function (m) {
              if (m.kind === 'peng' && c[m.tiles[0]]) a.push({
                kind: 'buGang',
                tile: m.tiles[0]
              });
            });
          }
          return a;
        };
        _proto.act = function act(seat, action) {
          if (!Number.isInteger(seat) || seat < 0 || seat > 3) throw Error('座位错误');
          var key = function key(a) {
            var _a$tile;
            return a.kind + ":" + ((_a$tile = a.tile) != null ? _a$tile : '') + ":" + (a.tiles || []).join(',');
          };
          var allowed = this.actions(seat).find(function (a) {
            return key(a) === key(action);
          });
          if (!allowed) throw Error('当前不能执行此操作');
          action = allowed;
          var responding = this.phase === 'claim' ? this.pending : undefined;
          if (this.phase === 'claim') {
            this.pending.replies[seat] = action;
            this.resolve();
          } else if (action.kind === 'hu') this.finish(seat, seat, -1);else if (action.kind === 'discard') {
            this.remove(seat, [action.tile]);
            this.players[seat].river.push(action.tile);
            this.offer(action.tile, seat, false);
          } else if (action.kind === 'anGang') {
            this.remove(seat, Array(4).fill(action.tile));
            this.players[seat].melds.push({
              kind: 'anGang',
              tiles: Array(4).fill(action.tile),
              from: seat
            });
            this.draw(true);
          } else if (action.kind === 'buGang') this.offer(action.tile, seat, true);
          // 同一响应窗口共用版本号，避免两位玩家同时响应时第二人的请求被误判过期。
          if (!responding || this.pending !== responding) this.revision++;
          this.sort();
        };
        _proto.offer = function offer(tile, from, rob) {
          var _this = this;
          var options = {};
          var _loop = function _loop() {
            var seat = (from + d) % 4,
              p = _this.players[seat],
              n = counts(p.hand)[tile];
            var a = [];
            if (isWin([].concat(p.hand, [tile]), p.melds.length)) a.push({
              kind: 'hu'
            });
            if (!rob) {
              if (n >= 3 && _this.wall.length) a.push({
                kind: 'gang',
                tile: tile
              });
              if (n >= 2) a.push({
                kind: 'peng',
                tile: tile
              });
              if (d === 1) chiOptions(p.hand, tile).forEach(function (tiles) {
                return a.push({
                  kind: 'chi',
                  tile: tile,
                  tiles: tiles
                });
              });
            }
            if (a.length) options[seat] = [].concat(a, [{
              kind: 'pass'
            }]);
          };
          for (var d = 1; d <= 3; d++) {
            _loop();
          }
          this.pending = {
            tile: tile,
            from: from,
            rob: rob,
            options: options,
            replies: {}
          };
          this.phase = 'claim';
          this.timer(10);
          this.resolve();
        };
        _proto.resolve = function resolve() {
          var q = this.pending;
          if (Object.keys(q.options).some(function (s) {
            return !q.replies[Number(s)];
          })) return;
          // 胡 > 杠/碰 > 吃；同级按放牌者下家方向取最近者（截胡）。
          var priority = {
            hu: 3,
            gang: 2,
            peng: 2,
            chi: 1,
            pass: 0
          };
          var contenders = Object.entries(q.replies).map(function (_ref) {
            var s = _ref[0],
              a = _ref[1];
            return {
              seat: Number(s),
              a: a
            };
          }).filter(function (x) {
            return x.a.kind !== 'pass';
          }).sort(function (a, b) {
            return priority[b.a.kind] - priority[a.a.kind] || (a.seat - q.from + 4) % 4 - (b.seat - q.from + 4) % 4;
          });
          this.pending = undefined;
          if (!contenders.length) {
            if (q.rob) {
              this.remove(q.from, [q.tile]);
              var m = this.players[q.from].melds.find(function (m) {
                return m.kind === 'peng' && m.tiles[0] === q.tile;
              });
              m.kind = 'gang';
              m.tiles.push(q.tile);
              this.turn = q.from;
              this.draw(true);
            } else {
              this.turn = (q.from + 1) % 4;
              this.draw(false);
            }
            return;
          }
          var _contenders$ = contenders[0],
            seat = _contenders$.seat,
            a = _contenders$.a;
          if (a.kind === 'hu') {
            if (q.rob) this.remove(q.from, [q.tile]);else this.players[q.from].river.pop();
            this.players[seat].hand.push(q.tile);
            this.finish(seat, q.from, q.tile);
            return;
          }
          this.players[q.from].river.pop();
          var own = a.kind === 'chi' ? a.tiles : Array(a.kind === 'gang' ? 3 : 2).fill(q.tile);
          this.remove(seat, own);
          this.players[seat].melds.push({
            kind: a.kind,
            tiles: [].concat(own, [q.tile]).sort(function (a, b) {
              return a - b;
            }),
            from: q.from
          });
          this.turn = seat;
          this.phase = 'discard';
          this.drawn = false;
          this.timer(20);
          if (a.kind === 'gang') this.draw(true);
        };
        _proto.draw = function draw(supplement) {
          if (!this.wall.length) {
            this.phase = 'over';
            this.result = {
              winner: -1,
              from: -1,
              tile: -1,
              scores: [0, 0, 0, 0]
            };
            return;
          }
          // 普通摸牌取牌墙尾端；杠后补牌从另一端取。
          this.players[this.turn].hand.push(supplement ? this.wall.shift() : this.wall.pop());
          this.phase = 'discard';
          this.drawn = true;
          this.timer(20);
          this.sort();
        };
        _proto.finish = function finish(winner, from, tile) {
          var scores = [0, 0, 0, 0];
          if (winner === from) {
            scores.fill(-1);
            scores[winner] = 3;
          } else {
            scores[winner] = 1;
            scores[from] = -1;
          }
          this.result = {
            winner: winner,
            from: from,
            tile: tile,
            scores: scores
          };
          this.phase = 'over';
        };
        _proto.tick = function tick() {
          if (this.phase === 'over' || this.now() < this.deadline) return;
          if (this.phase === 'discard') this.act(this.turn, {
            kind: 'discard',
            tile: this.players[this.turn].hand[this.players[this.turn].hand.length - 1]
          });else {
            var q = this.pending;
            Object.keys(q.options).forEach(function (s) {
              var _q$replies, _Number, _q$replies$_Number;
              (_q$replies$_Number = (_q$replies = q.replies)[_Number = Number(s)]) != null ? _q$replies$_Number : _q$replies[_Number] = {
                kind: 'pass'
              };
            });
            this.resolve();
            this.revision++;
            this.sort();
          }
        };
        _proto.view = function view(seat) {
          var _this2 = this;
          return {
            players: this.players.map(function (p, i) {
              return {
                hand: i === seat || _this2.phase === 'over' ? [].concat(p.hand) : [],
                count: p.hand.length,
                melds: p.melds.map(function (m) {
                  return _extends({}, m, {
                    tiles: m.kind === 'anGang' && i !== seat && _this2.phase !== 'over' ? [-1, -1, -1, -1] : [].concat(m.tiles)
                  });
                }),
                river: [].concat(p.river)
              };
            }),
            turn: this.turn,
            phase: this.phase,
            left: this.wall.length,
            deadline: this.deadline,
            actions: this.actions(seat),
            pending: this.pending ? {
              tile: this.pending.tile,
              from: this.pending.from
            } : undefined,
            result: this.result,
            revision: this.revision
          };
        };
        return Game;
      }());
      cclegacy._RF.pop();
    }
  };
});

System.register("chunks:///_virtual/Lobby.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './NetworkManager.ts', './UI.ts'], function (exports) {
  var _inheritsLoose, _asyncToGenerator, _regeneratorRuntime, cclegacy, _decorator, sys, BlockInputEvents, director, Component, NetworkManager, root, text, palette, box, input, button, node, clear;
  return {
    setters: [function (module) {
      _inheritsLoose = module.inheritsLoose;
      _asyncToGenerator = module.asyncToGenerator;
      _regeneratorRuntime = module.regeneratorRuntime;
    }, function (module) {
      cclegacy = module.cclegacy;
      _decorator = module._decorator;
      sys = module.sys;
      BlockInputEvents = module.BlockInputEvents;
      director = module.director;
      Component = module.Component;
    }, function (module) {
      NetworkManager = module.NetworkManager;
    }, function (module) {
      root = module.root;
      text = module.text;
      palette = module.palette;
      box = module.box;
      input = module.input;
      button = module.button;
      node = module.node;
      clear = module.clear;
    }],
    execute: function () {
      var _dec, _class;
      cclegacy._RF.push({}, "805d5dx/z3gS+omdl7uk4l2", "Lobby", undefined);
      var ccclass = _decorator.ccclass;
      var Lobby = exports('Lobby', (_dec = ccclass('Lobby'), _dec(_class = /*#__PURE__*/function (_Component) {
        _inheritsLoose(Lobby, _Component);
        function Lobby() {
          var _this;
          for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) {
            args[_key] = arguments[_key];
          }
          _this = _Component.call.apply(_Component, [this].concat(args)) || this;
          _this.net = NetworkManager.instance;
          _this.seats = void 0;
          _this.status = void 0;
          _this.busy = false;
          return _this;
        }
        var _proto = Lobby.prototype;
        _proto.onLoad = function onLoad() {
          var _this2 = this;
          var r = root(this.node);
          text(r, '青竹 · 麻将', 0, 295, 44, palette.gold);
          text(r, '推倒胡  /  四人一桌  /  无需账号', 0, 245, 18, palette.muted);
          box(r, -300, -5, 560, 440);
          box(r, 300, -5, 560, 440);
          text(r, '相聚一桌', -300, 180, 25);
          text(r, '房间与座位', 300, 180, 25);
          var nick = input(r, '昵称', sys.localStorage.getItem('nick') || '竹林牌友', -300, 125, 470);
          text(r, '六位房间号', -300, 65, 18, palette.muted);
          var code = input(r, '输入朋友分享的房间号', sys.localStorage.getItem('lastRoom') || '', -300, 5, 470);
          code.maxLength = 6;
          var save = function save() {
            if (_this2.net.state) throw Error('请先离开或关闭当前房间');
            sys.localStorage.setItem('nick', nick.string);
          };
          var run = /*#__PURE__*/function () {
            var _ref = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee(fn) {
              return _regeneratorRuntime().wrap(function _callee$(_context) {
                while (1) switch (_context.prev = _context.next) {
                  case 0:
                    if (!_this2.busy) {
                      _context.next = 2;
                      break;
                    }
                    return _context.abrupt("return");
                  case 2:
                    _this2.busy = true;
                    _context.prev = 3;
                    save();
                    _context.next = 7;
                    return fn();
                  case 7:
                    _context.next = 12;
                    break;
                  case 9:
                    _context.prev = 9;
                    _context.t0 = _context["catch"](3);
                    _this2.status.string = _context.t0.message;
                  case 12:
                    _context.prev = 12;
                    _this2.busy = false;
                    return _context.finish(12);
                  case 15:
                  case "end":
                    return _context.stop();
                }
              }, _callee, null, [[3, 9, 12, 15]]);
            }));
            return function run(_x) {
              return _ref.apply(this, arguments);
            };
          }();
          button(r, '加入房间', -300, -75, 470, function () {
            void run(function () {
              return _this2.net.join(code.string, nick.string);
            });
          });
          button(r, '创建房间', -300, -145, 470, function () {
            void run(function () {
              return _this2.net.createInternet(nick.string);
            });
          });
          this.seats = node(r, 'Seats', 300, 30, 500, 260);
          button(r, '四人到齐 · 开始', 300, -150, 240, function () {
            _this2.net.stayInLobby = false;
            _this2.net.send({
              type: 'start'
            });
          });
          button(r, '离开房间', 180, -205, 140, function () {
            return _this2.net.send({
              type: 'leave'
            });
          });
          button(r, '关闭本机房间', 390, -205, 200, function () {
            return _this2.net.closeHost();
          });
          this.status = text(r, '', 0, -265, 18, palette.gold, 1180, 46);
          text(r, '公共测试联机 · 房主请保持游戏前台 · 服务可能暂时不可用', 0, -310, 16, palette.muted, 1180);
          button(r, '连接设置', 490, 295, 180, function () {
            var overlay = box(r, 0, 0, 1280, 720, palette.bg);
            overlay.addComponent(BlockInputEvents);
            box(overlay, 0, 0, 740, 490);
            text(overlay, '连接设置', 0, 185, 32, palette.gold);
            text(overlay, '默认 auto 免配置；自有服务器可填 HTTPS 地址', 0, 132, 18, palette.muted);
            var address = input(overlay, 'auto 或 https://你的服务地址', _this2.net.directory, 0, 70, 620);
            button(overlay, '保存地址', 0, 0, 280, function () {
              if (_this2.net.state) {
                _this2.status.string = '请先退出当前房间，再更换服务器';
                return;
              }
              _this2.net.directory = address.string.trim().replace(/\/$/, '');
              sys.localStorage.setItem('directory', _this2.net.directory);
              overlay.destroy();
              _this2.status.string = '服务器地址已保存';
            });
            button(overlay, '清除本房间重连记录', 0, -65, 360, function () {
              _this2.net.forget();
              overlay.destroy();
              _this2.status.string = '已清除本房间凭证，请重新加入';
            });
            text(overlay, '房主需保持游戏在前台运行', 0, -135, 16, palette.muted);
            button(overlay, '返回', 0, -190, 180, function () {
              return overlay.destroy();
            });
          });
          this.net.onChange = function () {
            return _this2.refresh();
          };
          this.net.onError = function (m) {
            return _this2.status.string = m;
          };
          this.refresh();
        };
        _proto.refresh = function refresh() {
          var _this3 = this;
          var s = this.net.state;
          if (s != null && s.game && s.game.phase !== 'over' && !this.net.stayInLobby) {
            director.loadScene('Table');
            return;
          }
          clear(this.seats);
          text(this.seats, s ? "\u623F\u95F4 " + s.code : '尚未加入房间', 0, 95, 24, palette.gold);
          for (var i = 0; i < 4; i++) {
            var p = s == null ? void 0 : s.members[i];
            text(this.seats, ['东', '南', '西', '北'][i] + "  " + (p ? p.nick + " \xB7 " + (p.online ? '在线' : '离线') : '等待入座'), 0, 45 - i * 42, 21, p ? palette.cream : palette.muted, 450);
          }
          this.status.string = this.net.status;
          if (s != null && s.game) button(this.seats, '返回牌桌 / 查看结果', 0, -135, 220, function () {
            _this3.net.stayInLobby = false;
            director.loadScene('Table');
          });
        };
        _proto.onDestroy = function onDestroy() {
          this.net.onChange = undefined;
          this.net.onError = undefined;
        };
        return Lobby;
      }(Component)) || _class));
      cclegacy._RF.pop();
    }
  };
});

System.register("chunks:///_virtual/main", ['./Game.ts', './Room.ts', './Tiles.ts', './NativeHost.ts', './NetworkManager.ts', './PublicRelay.ts', './RelayHost.ts', './Lobby.ts', './Table.ts', './UI.ts'], function () {
  return {
    setters: [null, null, null, null, null, null, null, null, null, null],
    execute: function () {}
  };
});

System.register("chunks:///_virtual/NativeHost.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc'], function (exports) {
  var _createForOfIteratorHelperLoose, _asyncToGenerator, _regeneratorRuntime, cclegacy;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _asyncToGenerator = module.asyncToGenerator;
      _regeneratorRuntime = module.regeneratorRuntime;
    }, function (module) {
      cclegacy = module.cclegacy;
    }],
    execute: function () {
      cclegacy._RF.push({}, "a41e9G5eLypMuptJqqJGyPX", "NativeHost", undefined);
      /** Cocos 自带的 C++ WebSocket Server。仅原生构建可用，浏览器不可监听端口。 */
      var NativeHost = exports('NativeHost', /*#__PURE__*/function () {
        function NativeHost() {
          this.server = void 0;
          this.clients = new Map();
          this.events = [];
          this.sequence = 0;
          this.lastSeen = new Map();
        }
        var _proto = NativeHost.prototype;
        _proto.start = /*#__PURE__*/function () {
          var _start = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee(port) {
            var _this = this;
            var Constructor, server;
            return _regeneratorRuntime().wrap(function _callee$(_context) {
              while (1) switch (_context.prev = _context.next) {
                case 0:
                  Constructor = globalThis.WebSocketServer;
                  if (Constructor) {
                    _context.next = 3;
                    break;
                  }
                  throw Error('当前构建未启用 WebSocket Server，请按打包文档开启；浏览器请使用 Node 房主。');
                case 3:
                  server = new Constructor();
                  this.server = server;
                  server.onconnection = function (c) {
                    if (_this.clients.size >= 32) {
                      c.close();
                      return;
                    }
                    var id = String(++_this.sequence);
                    _this.clients.set(id, c);
                    _this.lastSeen.set(id, Date.now());
                    c.onmessage = function (data) {
                      if (typeof data !== 'string' || data.length > 4096 || _this.events.length >= 512) {
                        c.close();
                        return;
                      }
                      _this.lastSeen.set(id, Date.now());
                      _this.events.push("message\n" + id + "\n" + data);
                    };
                    c.onclose = function () {
                      _this.clients["delete"](id);
                      _this.lastSeen["delete"](id);
                      _this.events.push("close\n" + id + "\n");
                    };
                  };
                  _context.next = 8;
                  return new Promise(function (resolve, reject) {
                    server.listen(port, '0.0.0.0', function (error) {
                      return error ? reject(Error(String(error))) : resolve();
                    });
                  });
                case 8:
                case "end":
                  return _context.stop();
              }
            }, _callee, this);
          }));
          function start(_x) {
            return _start.apply(this, arguments);
          }
          return start;
        }();
        _proto.poll = function poll() {
          for (var _iterator = _createForOfIteratorHelperLoose(this.lastSeen), _step; !(_step = _iterator()).done;) {
            var _step$value = _step.value,
              id = _step$value[0],
              time = _step$value[1];
            if (Date.now() - time > 20000) {
              var _this$clients$get;
              this.lastSeen["delete"](id);
              (_this$clients$get = this.clients.get(id)) == null || _this$clients$get.close();
            }
          }
          return this.events.shift() || '';
        };
        _proto.send = function send(id, text) {
          var _this$clients$get2;
          (_this$clients$get2 = this.clients.get(id)) == null || _this$clients$get2.send(text);
        };
        _proto.stop = function stop() {
          var _this$server;
          for (var _iterator2 = _createForOfIteratorHelperLoose(this.clients.values()), _step2; !(_step2 = _iterator2()).done;) {
            var _c = _step2.value;
            _c.close();
          }
          (_this$server = this.server) == null || _this$server.close();
          this.clients.clear();
          this.lastSeen.clear();
          this.events = [];
        };
        return NativeHost;
      }());
      cclegacy._RF.pop();
    }
  };
});

System.register("chunks:///_virtual/NetworkManager.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './Room.ts', './NativeHost.ts', './RelayHost.ts', './PublicRelay.ts', './sha256.mjs_cjs=&original=.js', './sha256.js'], function (exports) {
  var _asyncToGenerator, _regeneratorRuntime, _createForOfIteratorHelperLoose, cclegacy, sys, Room, NativeHost, RelayHost, PublicSocket, PublicHost, _cjsExports;
  return {
    setters: [function (module) {
      _asyncToGenerator = module.asyncToGenerator;
      _regeneratorRuntime = module.regeneratorRuntime;
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      cclegacy = module.cclegacy;
      sys = module.sys;
    }, function (module) {
      Room = module.Room;
    }, function (module) {
      NativeHost = module.NativeHost;
    }, function (module) {
      RelayHost = module.RelayHost;
    }, function (module) {
      PublicSocket = module.PublicSocket;
      PublicHost = module.PublicHost;
    }, null, function (module) {
      _cjsExports = module.default;
    }],
    execute: function () {
      var _class;
      cclegacy._RF.push({}, "732dcN/Er1cx+44P9QazSgJ", "NetworkManager", undefined);
      // Creator 将 CommonJS 包转换成默认导出，不能直接使用其命名导出。
      var sha256 = _cjsExports.sha256;
      var NetworkManager = exports('NetworkManager', /*#__PURE__*/function () {
        function NetworkManager() {
          this.state = void 0;
          this.onChange = void 0;
          this.onError = void 0;
          this.directory = 'auto';
          this.status = '公共测试联机 · 无需配置';
          this.isHost = false;
          this.stayInLobby = false;
          this.ws = void 0;
          this.room = void 0;
          this["native"] = void 0;
          this.relay = void 0;
          this.stopped = true;
          this.endpoint = '';
          this.code = '';
          this.nick = '';
          this.token = '';
          this.ownerKey = '';
          this.directoryKey = '';
          this.reconnectTimer = void 0;
          this.reconnectAttempts = 0;
          this.publicIdentity = '';
          this.heartbeat = void 0;
          this.hostTimer = void 0;
          this.renew = void 0;
          this.lastReceive = 0;
          this.clockOffset = 0;
          this.directory = sys.localStorage.getItem('directory') || this.directory;
        }
        var _proto = NetworkManager.prototype;
        _proto.request = /*#__PURE__*/function () {
          var _request = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee(path, method, body, key) {
            var _this = this;
            return _regeneratorRuntime().wrap(function _callee$(_context) {
              while (1) switch (_context.prev = _context.next) {
                case 0:
                  if (method === void 0) {
                    method = 'GET';
                  }
                  return _context.abrupt("return", new Promise(function (resolve, reject) {
                    var xhr = new XMLHttpRequest();
                    xhr.open(method, _this.directory.replace(/\/$/, '') + path);
                    xhr.timeout = 8000;
                    xhr.setRequestHeader('Content-Type', 'application/json');
                    if (key) xhr.setRequestHeader('Authorization', "Bearer " + key);
                    xhr.onload = function () {
                      try {
                        var data = JSON.parse(xhr.responseText);
                        if (xhr.status < 200 || xhr.status >= 300) reject(Error(data.error || '目录请求失败'));else resolve(data);
                      } catch (e) {
                        reject(e);
                      }
                    };
                    xhr.onerror = function () {
                      return reject(Error('无法连接房间目录，请检查地址与网络'));
                    };
                    xhr.ontimeout = function () {
                      return reject(Error('房间目录请求超时'));
                    };
                    xhr.send(body ? JSON.stringify(body) : null);
                  }));
                case 2:
                case "end":
                  return _context.stop();
              }
            }, _callee);
          }));
          function request(_x, _x2, _x3, _x4) {
            return _request.apply(this, arguments);
          }
          return request;
        }();
        _proto.create = /*#__PURE__*/function () {
          var _create = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee2(nick, advertised, port) {
            var _this2 = this;
            var _native, data, serial;
            return _regeneratorRuntime().wrap(function _callee2$(_context2) {
              while (1) switch (_context2.prev = _context2.next) {
                case 0:
                  if (port === void 0) {
                    port = 8788;
                  }
                  if (!this.isHost) {
                    _context2.next = 3;
                    break;
                  }
                  throw Error('已有房间，请先关闭');
                case 3:
                  _native = new NativeHost();
                  if (/^wss?:\/\/[^\s]+$/.test(advertised)) {
                    _context2.next = 6;
                    break;
                  }
                  throw Error('请输入其他设备可达的 ws://房主IP:8788 地址');
                case 6:
                  _context2.prev = 6;
                  _context2.next = 9;
                  return _native.start(port);
                case 9:
                  _context2.next = 11;
                  return this.request('/rooms', 'POST', {
                    endpoint: advertised
                  });
                case 11:
                  data = _context2.sent;
                  this.directoryKey = data.key;
                  this.code = data.code;
                  this["native"] = _native;
                  this.isHost = true;
                  this.ownerKey = sha256(data.key + ':owner');
                  serial = 0; // 目录产生 256 位随机管理密钥。派生独立座位令牌，客户端拿不到种子。
                  this.room = new Room(this.code, this.ownerKey, function (id, data) {
                    return _native.send(id, JSON.stringify(data));
                  }, function () {
                    return sha256(data.key + ':seat:' + ++serial);
                  });
                  this.hostTimer = setInterval(function () {
                    var _this2$room;
                    for (var i = 0; i < 128; i++) {
                      var event = _native.poll();
                      if (!event) break;
                      var first = event.indexOf('\n'),
                        second = event.indexOf('\n', first + 1);
                      var type = event.slice(0, first),
                        id = event.slice(first + 1, second);
                      if (type === 'message') _this2.room.receive(id, event.slice(second + 1));else if (type === 'close') _this2.room.disconnect(id);
                    }
                    (_this2$room = _this2.room) == null || _this2$room.tick();
                  }, 30);
                  this.renew = setInterval(function () {
                    void _this2.request("/rooms/" + _this2.code, 'PUT', undefined, _this2.directoryKey)["catch"](function (e) {
                      return _this2.onError == null ? void 0 : _this2.onError("\u623F\u95F4\u53F7\u7EED\u671F\u5931\u8D25\uFF1A" + e.message);
                    });
                  }, 25000);
                  this.token = '';
                  this.nick = nick;
                  this.endpoint = "ws://127.0.0.1:" + port;
                  this.reconnectAttempts = 0;
                  this.publicIdentity = '';
                  this.connect();
                  _context2.next = 31;
                  break;
                case 27:
                  _context2.prev = 27;
                  _context2.t0 = _context2["catch"](6);
                  _native.stop();
                  throw _context2.t0;
                case 31:
                case "end":
                  return _context2.stop();
              }
            }, _callee2, this, [[6, 27]]);
          }));
          function create(_x5, _x6, _x7) {
            return _create.apply(this, arguments);
          }
          return create;
        }();
        _proto.createInternet = /*#__PURE__*/function () {
          var _createInternet = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee3(nick) {
            var _this3 = this;
            var relay, data, serial, peers;
            return _regeneratorRuntime().wrap(function _callee3$(_context3) {
              while (1) switch (_context3.prev = _context3.next) {
                case 0:
                  if (!(this.isHost || this.state)) {
                    _context3.next = 2;
                    break;
                  }
                  throw Error('请先离开当前房间');
                case 2:
                  if (this.directory === 'auto') PublicSocket.requireSecureContext();
                  this.publicIdentity = '';
                  this.reconnectAttempts = 0;
                  relay = this.directory === 'auto' ? new PublicHost() : new RelayHost();
                  _context3.prev = 3;
                  _context3.next = 6;
                  return relay.start(this.directory);
                case 6:
                  data = _context3.sent;
                  this.relay = relay;
                  this.isHost = true;
                  this.code = data.code;
                  this.ownerKey = sha256(data.key + ':owner');
                  this.directoryKey = '';
                  serial = 0;
                  peers = new Set();
                  this.room = new Room(this.code, this.ownerKey, function (id, m) {
                    return relay.send(id, m);
                  }, function () {
                    return sha256(data.key + ':seat:' + ++serial);
                  });
                  relay.onMessage = function (id, raw) {
                    var _this3$room;
                    peers.add(id);
                    (_this3$room = _this3.room) == null || _this3$room.receive(id, raw);
                  };
                  relay.onClosePeer = function (id) {
                    var _this3$room2;
                    peers["delete"](id);
                    (_this3$room2 = _this3.room) == null || _this3$room2.disconnect(id);
                  };
                  relay.onResume = function (ids) {
                    var _this3$room3;
                    var current = new Set(ids);
                    for (var _iterator = _createForOfIteratorHelperLoose(peers), _step; !(_step = _iterator()).done;) {
                      var id = _step.value;
                      if (!current.has(id)) {
                        var _this3$room4;
                        (_this3$room4 = _this3.room) == null || _this3$room4.disconnect(id);
                        peers["delete"](id);
                      }
                    }
                    (_this3$room3 = _this3.room) == null || _this3$room3.broadcast();
                  };
                  relay.onStatus = function (online) {
                    if (!online) _this3.onError == null || _this3.onError('房主网络中断，正在恢复公网连接');
                  };
                  this.hostTimer = setInterval(function () {
                    var _this3$room5;
                    return (_this3$room5 = _this3.room) == null ? void 0 : _this3$room5.tick();
                  }, 100);
                  this.token = '';
                  this.nick = nick;
                  if (!(this.directory === 'auto')) {
                    _context3.next = 26;
                    break;
                  }
                  _context3.t0 = "public://" + this.code;
                  _context3.next = 29;
                  break;
                case 26:
                  _context3.next = 28;
                  return this.request("/rooms/" + this.code);
                case 28:
                  _context3.t0 = _context3.sent.endpoint;
                case 29:
                  this.endpoint = _context3.t0;
                  this.connect();
                  _context3.next = 41;
                  break;
                case 33:
                  _context3.prev = 33;
                  _context3.t1 = _context3["catch"](3);
                  relay.stop();
                  clearInterval(this.hostTimer);
                  this.room = undefined;
                  this.relay = undefined;
                  this.isHost = false;
                  throw _context3.t1;
                case 41:
                case "end":
                  return _context3.stop();
              }
            }, _callee3, this, [[3, 33]]);
          }));
          function createInternet(_x8) {
            return _createInternet.apply(this, arguments);
          }
          return createInternet;
        }();
        _proto.join = /*#__PURE__*/function () {
          var _join = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee4(code, nick, ownerKey) {
            var endpoint;
            return _regeneratorRuntime().wrap(function _callee4$(_context4) {
              while (1) switch (_context4.prev = _context4.next) {
                case 0:
                  if (ownerKey === void 0) {
                    ownerKey = '';
                  }
                  if (/^\d{6}$/.test(code)) {
                    _context4.next = 3;
                    break;
                  }
                  throw Error('请输入六位房间号');
                case 3:
                  if (!this.isHost) {
                    _context4.next = 5;
                    break;
                  }
                  throw Error('请先关闭当前房间');
                case 5:
                  if (!(this.directory === 'auto')) {
                    _context4.next = 9;
                    break;
                  }
                  PublicSocket.requireSecureContext();
                  _context4.t0 = "public://" + code;
                  _context4.next = 12;
                  break;
                case 9:
                  _context4.next = 11;
                  return this.request("/rooms/" + code);
                case 11:
                  _context4.t0 = _context4.sent.endpoint;
                case 12:
                  endpoint = _context4.t0;
                  this.code = code;
                  this.nick = nick;
                  this.ownerKey = ownerKey;
                  this.endpoint = endpoint;
                  this.publicIdentity = '';
                  this.reconnectAttempts = 0;
                  this.token = this.directory === 'auto' ? '' : sys.localStorage.getItem(this.tokenKey()) || '';
                  this.connect();
                case 19:
                case "end":
                  return _context4.stop();
              }
            }, _callee4, this);
          }));
          function join(_x9, _x10, _x11) {
            return _join.apply(this, arguments);
          }
          return join;
        }();
        _proto.tokenKey = function tokenKey() {
          if (this.endpoint.startsWith('public://')) {
            return this.publicIdentity ? "seat:public:v3:" + this.publicIdentity : '';
          }
          return "seat:" + this.directory + ":" + this.code;
        };
        _proto.connect = function connect() {
          var _this$onChange,
            _this$ws,
            _this4 = this;
          this.stopped = false;
          clearTimeout(this.reconnectTimer);
          this.status = '连接中';
          (_this$onChange = this.onChange) == null || _this$onChange.call(this);
          _this$ws = this.ws;
          this.ws = undefined;
          _this$ws == null || _this$ws.close();
          var publicRoom = this.endpoint.startsWith('public://');
          var localDescriptor = publicRoom && this.isHost && this.relay && this.relay.descriptor;
          var ws = publicRoom ? new PublicSocket(this.code, this.publicIdentity, localDescriptor) : new WebSocket(this.endpoint);
          this.ws = ws;
          ws.onopen = function () {
            if (_this4.ws !== ws || _this4.stopped) return;
            if (publicRoom) {
              _this4.publicIdentity = ws.roomIdentity;
              _this4.token = sys.localStorage.getItem(_this4.tokenKey()) || '';
            }
            _this4.status = '已连接';
            _this4.lastReceive = Date.now();
            _this4.send({
              type: 'join',
              code: _this4.code,
              nick: _this4.nick,
              token: _this4.token,
              ownerKey: !publicRoom || (localDescriptor && PublicSocket.roomIdentity(_this4.code, localDescriptor) === ws.roomIdentity) ? _this4.ownerKey : ''
            });
          };
          ws.onmessage = function (event) {
            if (_this4.ws !== ws) return;
            _this4.lastReceive = Date.now();
            try {
              var m = JSON.parse(String(event.data));
              if (m.type === 'welcome') {
                _this4.reconnectAttempts = 0;
                _this4.token = m.token;
                sys.localStorage.setItem(_this4.tokenKey(), m.token);
                sys.localStorage.setItem('lastRoom', _this4.code);
              }
              if (m.type === 'state') {
                _this4.state = m.state;
                _this4.clockOffset = m.state.serverTime - Date.now();
                _this4.onChange == null || _this4.onChange();
              }
              if (m.type === 'error') _this4.onError == null || _this4.onError(m.message);
              if (m.type === 'relay_status' && !m.online) _this4.onError == null || _this4.onError('房主暂时离线，正在等待重连');
              if (m.type === 'replaced') {
                _this4.stopped = true;
                ws.close();
                _this4.onError == null || _this4.onError(m.message);
              }
              if (m.type === 'left') {
                sys.localStorage.removeItem(_this4.tokenKey());
                _this4.disconnect();
                _this4.state = undefined;
                _this4.onChange == null || _this4.onChange();
              }
            } catch (_unused) {
              _this4.onError == null || _this4.onError('收到无效网络消息');
            }
          };
          ws.onerror = function () {
            if (_this4.ws !== ws || _this4.stopped) return;
            _this4.status = '连接失败：请确认房间号、房主在线及网络可用';
            _this4.onChange == null || _this4.onChange();
          };
          ws.onclose = function () {
            if (_this4.ws !== ws) return;
            if (ws.permanentFailure || _this4.reconnectAttempts >= 5) {
              _this4.disconnect();
              _this4.state = undefined;
              _this4.status = ws.permanentFailure || (_this4.isHost ? '重连未成功，请检查网络，关闭房间后重建。' : '重连未成功，请检查网络后重新加入房间。');
              _this4.onError == null || _this4.onError(_this4.status);
              _this4.onChange == null || _this4.onChange();
              return;
            }
            _this4.status = _this4.stopped ? '已断开' : '断线，正在重连';
            _this4.onChange == null || _this4.onChange();
            if (!_this4.stopped) {
              _this4.reconnectAttempts++;
              _this4.reconnectTimer = setTimeout(function () {
                if (!_this4.stopped && _this4.ws === ws) _this4.connect();
              }, 2000);
            }
          };
          if (!this.heartbeat) this.heartbeat = setInterval(function () {
            var _this4$ws;
            if (_this4.stopped) return;
            if (Date.now() - _this4.lastReceive > 20000 && ((_this4$ws = _this4.ws) == null ? void 0 : _this4$ws.readyState) === WebSocket.OPEN) _this4.ws.close();else _this4.send({
              type: 'ping'
            });
          }, 5000);
        };
        _proto.send = function send(data) {
          var _this$ws2;
          if (((_this$ws2 = this.ws) == null ? void 0 : _this$ws2.readyState) === WebSocket.OPEN) this.ws.send(JSON.stringify(data));
        };
        _proto.action = function action(_action) {
          var _this$state;
          if ((_this$state = this.state) != null && _this$state.game) this.send({
            type: 'action',
            action: _action,
            revision: this.state.game.revision
          });
        };
        _proto.seconds = function seconds() {
          var _this$state2;
          return (_this$state2 = this.state) != null && _this$state2.game ? Math.max(0, Math.ceil((this.state.game.deadline - Date.now() - this.clockOffset) / 1000)) : 0;
        };
        _proto.disconnect = function disconnect() {
          var _this$ws3;
          this.stopped = true;
          this.status = '已断开';
          clearTimeout(this.reconnectTimer);
          clearInterval(this.heartbeat);
          this.heartbeat = undefined;
          _this$ws3 = this.ws;
          this.ws = undefined;
          _this$ws3 == null || _this$ws3.close();
        };
        _proto.closeHost = function closeHost() {
          var _this$native, _this$relay, _this$onChange2;
          if (this.isHost && this.directoryKey) void this.request("/rooms/" + this.code, 'DELETE', undefined, this.directoryKey)["catch"](function () {});
          this.disconnect();
          clearInterval(this.hostTimer);
          clearInterval(this.renew);
          (_this$native = this["native"]) == null || _this$native.stop();
          (_this$relay = this.relay) == null || _this$relay.stop();
          this.relay = undefined;
          this.room = undefined;
          this.isHost = false;
          this.state = undefined;
          (_this$onChange2 = this.onChange) == null || _this$onChange2.call(this);
        };
        _proto.forget = function forget() {
          if (this.code && this.tokenKey()) sys.localStorage.removeItem(this.tokenKey());
          this.token = '';
        };
        return NetworkManager;
      }());
      _class = NetworkManager;
      NetworkManager.instance = new _class();
      cclegacy._RF.pop();
    }
  };
});

System.register("chunks:///_virtual/PublicRelay.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc'], function (exports) {
  var _asyncToGenerator, _createClass, _regeneratorRuntime, _extends, _createForOfIteratorHelperLoose, cclegacy;
  return {
    setters: [function (module) {
      _asyncToGenerator = module.asyncToGenerator;
      _createClass = module.createClass;
      _regeneratorRuntime = module.regeneratorRuntime;
      _extends = module.extends;
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      cclegacy = module.cclegacy;
    }],
    execute: function () {
      cclegacy._RF.push({}, "2497df7lljRwIzIFbP+Coem", "PublicRelay", undefined);
      /**
       * 免部署的公共测试中继。MQTT 只负责转发，Room 仍在房主设备裁决。
       * 公共主题可被订阅，因此逐连接使用 ECDH P-256 + AES-GCM 加密，不能明文发送手牌。
       * 公共服务没有可用性承诺；正式运营应换成自有 WSS 服务。
       */
      var BROKER = 'wss://broker.emqx.io:8084/mqtt';
      var ROOT = 'qingzhu-mahjong/v2/';
      var utf = new TextEncoder(),
        decoder = new TextDecoder();
      var delay = function delay(ms) {
        return new Promise(function (r) {
          return setTimeout(r, ms);
        });
      };
      var random = function random(n) {
        if (n === void 0) {
          n = 16;
        }
        return Array.from(crypto.getRandomValues(new Uint8Array(n))).map(function (v) {
          return v.toString(16).padStart(2, '0');
        }).join('');
      };
      var bytes = function bytes(s) {
        var b = utf.encode(s);
        return [b.length >> 8, b.length & 255].concat(Array.from(b));
      };
      var b64 = function b64(b) {
        return btoa(String.fromCharCode.apply(String, b));
      };
      var un64 = function un64(s) {
        return Uint8Array.from(atob(s), function (v) {
          return v.charCodeAt(0);
        });
      };
      function pair() {
        return _pair.apply(this, arguments);
      }
      function _pair() {
        _pair = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee9() {
          return _regeneratorRuntime().wrap(function _callee9$(_context9) {
            while (1) switch (_context9.prev = _context9.next) {
              case 0:
                return _context9.abrupt("return", crypto.subtle.generateKey({
                  name: 'ECDH',
                  namedCurve: 'P-256'
                }, true, ['deriveKey']));
              case 1:
              case "end":
                return _context9.stop();
            }
          }, _callee9);
        }));
        return _pair.apply(this, arguments);
      }
      function keyFor(_x, _x2) {
        return _keyFor.apply(this, arguments);
      }
      function _keyFor() {
        _keyFor = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee10(privateKey, pub) {
          var p;
          return _regeneratorRuntime().wrap(function _callee10$(_context10) {
            while (1) switch (_context10.prev = _context10.next) {
              case 0:
                _context10.next = 2;
                return crypto.subtle.importKey('jwk', pub, {
                  name: 'ECDH',
                  namedCurve: 'P-256'
                }, false, []);
              case 2:
                p = _context10.sent;
                return _context10.abrupt("return", crypto.subtle.deriveKey({
                  name: 'ECDH',
                  "public": p
                }, privateKey, {
                  name: 'AES-GCM',
                  length: 256
                }, false, ['encrypt', 'decrypt']));
              case 4:
              case "end":
                return _context10.stop();
            }
          }, _callee10);
        }));
        return _keyFor.apply(this, arguments);
      }
      function encrypt(_x3, _x4) {
        return _encrypt.apply(this, arguments);
      }
      function _encrypt() {
        _encrypt = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee11(key, data) {
          var iv, body;
          return _regeneratorRuntime().wrap(function _callee11$(_context11) {
            while (1) switch (_context11.prev = _context11.next) {
              case 0:
                iv = crypto.getRandomValues(new Uint8Array(12));
                _context11.next = 3;
                return crypto.subtle.encrypt({
                  name: 'AES-GCM',
                  iv: iv
                }, key, utf.encode(JSON.stringify(data)));
              case 3:
                body = _context11.sent;
                return _context11.abrupt("return", {
                  iv: b64(iv),
                  body: b64(new Uint8Array(body))
                });
              case 5:
              case "end":
                return _context11.stop();
            }
          }, _callee11);
        }));
        return _encrypt.apply(this, arguments);
      }
      function decrypt(_x5, _x6) {
        return _decrypt.apply(this, arguments);
      }
      /** 仅实现本游戏需要的 MQTT 3.1.1 QoS 0，支持一个 WS 帧中的多个 MQTT 报文。 */
      function _decrypt() {
        _decrypt = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee12(key, m) {
          return _regeneratorRuntime().wrap(function _callee12$(_context12) {
            while (1) switch (_context12.prev = _context12.next) {
              case 0:
                if (!(m.body.length > 100000 || m.iv.length !== 16)) {
                  _context12.next = 2;
                  break;
                }
                throw Error('无效中继消息');
              case 2:
                _context12.t0 = JSON;
                _context12.t1 = decoder;
                _context12.next = 6;
                return crypto.subtle.decrypt({
                  name: 'AES-GCM',
                  iv: un64(m.iv)
                }, key, un64(m.body));
              case 6:
                _context12.t2 = _context12.sent;
                _context12.t3 = _context12.t1.decode.call(_context12.t1, _context12.t2);
                return _context12.abrupt("return", _context12.t0.parse.call(_context12.t0, _context12.t3));
              case 9:
              case "end":
                return _context12.stop();
            }
          }, _callee12);
        }));
        return _decrypt.apply(this, arguments);
      }
      var PublicBus = exports('PublicBus', /*#__PURE__*/function () {
        function PublicBus() {
          this.ws = void 0;
          this.serial = 0;
          this.pending = new Map();
          this.ping = void 0;
          this.last = 0;
          this.stopped = false;
          this.onMessage = void 0;
          this.onClose = void 0;
        }
        var _proto = PublicBus.prototype;
        _proto.start = /*#__PURE__*/function () {
          var _start = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee(will) {
            var _this = this;
            return _regeneratorRuntime().wrap(function _callee$(_context) {
              while (1) switch (_context.prev = _context.next) {
                case 0:
                  this.stopped = false;
                  _context.next = 3;
                  return new Promise(function (resolve, reject) {
                    var ws = new WebSocket(BROKER, 'mqtt');
                    _this.ws = ws;
                    ws.binaryType = 'arraybuffer';
                    var settled = false;
                    var timer = setTimeout(function () {
                      ws.close();
                      reject(Error('公共测试中继连接超时，请稍后重试'));
                    }, 12000);
                    ws.onopen = function () {
                      // clean session；房主的遗嘱删除过期房间入口。
                      var payload = [].concat(bytes('qz-' + random(12)), will ? [].concat(bytes(will), [0, 0]) : []);
                      _this.packet(0x10, [0, 4, 77, 81, 84, 84, 4, will ? 0x26 : 2, 0, 30].concat(payload));
                    };
                    ws.onmessage = function (e) {
                      _this.last = Date.now();
                      var data = new Uint8Array(e.data);
                      var pos = 0;
                      try {
                        while (pos < data.length) {
                          var h = data[pos++];
                          var n = 0,
                            mult = 1,
                            v = 0,
                            count = 0;
                          do {
                            v = data[pos++];
                            n += (v & 127) * mult;
                            mult *= 128;
                            if (++count > 4) throw Error('MQTT 长度错误');
                          } while (v & 128);
                          var body = data.slice(pos, pos + n);
                          pos += n;
                          if (pos > data.length) throw Error('MQTT 数据不完整');
                          if (h === 0x20) {
                            if (body[1] !== 0) throw Error('公共中继拒绝连接');
                            clearTimeout(timer);
                            settled = true;
                            resolve();
                          } else if (h >> 4 === 9) {
                            var _this$pending$get;
                            var _id = body[0] << 8 | body[1];
                            (_this$pending$get = _this.pending.get(_id)) == null || _this$pending$get();
                            _this.pending["delete"](_id);
                          } else if (h >> 4 === 3) {
                            var size = body[0] << 8 | body[1];
                            _this.onMessage == null || _this.onMessage(decoder.decode(body.slice(2, 2 + size)), decoder.decode(body.slice(2 + size)));
                          }
                        }
                      } catch (_unused) {
                        ws.close();
                      }
                    };
                    ws.onerror = function () {};
                    ws.onclose = function () {
                      clearTimeout(timer);
                      clearInterval(_this.ping);
                      for (var _iterator = _createForOfIteratorHelperLoose(_this.pending.values()), _step; !(_step = _iterator()).done;) {
                        var fn = _step.value;
                        fn();
                      }
                      _this.pending.clear();
                      if (!settled) reject(Error('公共测试中继暂时不可用'));
                      if (!_this.stopped) _this.onClose == null || _this.onClose();
                    };
                  });
                case 3:
                  this.last = Date.now();
                  this.ping = setInterval(function () {
                    var _this$ws;
                    if (Date.now() - _this.last > 45000) (_this$ws = _this.ws) == null || _this$ws.close();else _this.packet(0xc0, []);
                  }, 15000);
                case 5:
                case "end":
                  return _context.stop();
              }
            }, _callee, this);
          }));
          function start(_x7) {
            return _start.apply(this, arguments);
          }
          return start;
        }();
        _proto.packet = function packet(header, body) {
          var _this$ws2;
          if (((_this$ws2 = this.ws) == null ? void 0 : _this$ws2.readyState) !== WebSocket.OPEN) return;
          var n = body.length;
          var len = [];
          do {
            var digit = n % 128;
            n = Math.floor(n / 128);
            if (n) digit |= 128;
            len.push(digit);
          } while (n);
          this.ws.send(new Uint8Array([header].concat(len, body)));
        };
        _proto.subscribe = function subscribe(topic) {
          var _this2 = this;
          return new Promise(function (resolve, reject) {
            var id = ++_this2.serial;
            var timer = setTimeout(function () {
              _this2.pending["delete"](id);
              reject(Error('订阅房间超时'));
            }, 8000);
            _this2.pending.set(id, function () {
              clearTimeout(timer);
              resolve();
            });
            _this2.packet(0x82, [id >> 8, id & 255].concat(bytes(topic), [0]));
          });
        };
        _proto.publish = function publish(topic, data, retain) {
          if (retain === void 0) {
            retain = false;
          }
          this.packet(retain ? 0x31 : 0x30, [].concat(bytes(topic), Array.from(utf.encode(data))));
        };
        _proto.stop = function stop() {
          var _this$ws3;
          this.stopped = true;
          clearInterval(this.ping);
          this.packet(0xe0, []);
          (_this$ws3 = this.ws) == null || _this$ws3.close();
        };
        return PublicBus;
      }());
      function findRoom(_x8) {
        return _findRoom.apply(this, arguments);
      }
      function _findRoom() {
        _findRoom = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee13(code) {
          var bus, found;
          return _regeneratorRuntime().wrap(function _callee13$(_context13) {
            while (1) switch (_context13.prev = _context13.next) {
              case 0:
                bus = new PublicBus();
                bus.onMessage = function (_t, s) {
                  try {
                    var d = JSON.parse(s);
                    if (d.version === 2 && d.code === code && Date.now() - d.time < 25000 && /^[a-f0-9]{32}$/.test(d.session)) found = d;
                  } catch (_unused2) {}
                };
                _context13.prev = 2;
                _context13.next = 5;
                return bus.start();
              case 5:
                _context13.next = 7;
                return bus.subscribe(ROOT + 'room/' + code);
              case 7:
                _context13.next = 9;
                return delay(650);
              case 9:
                return _context13.abrupt("return", found);
              case 10:
                _context13.prev = 10;
                bus.stop();
                return _context13.finish(10);
              case 13:
              case "end":
                return _context13.stop();
            }
          }, _callee13, null, [[2,, 10, 13]]);
        }));
        return _findRoom.apply(this, arguments);
      }
      var PublicHost = exports('PublicHost', /*#__PURE__*/function () {
        function PublicHost() {
          this.bus = void 0;
          this.keys = void 0;
          this.descriptor = void 0;
          this.peers = new Map();
          this.timer = void 0;
          this.retry = void 0;
          this.stopped = false;
          this.incoming = Promise.resolve();
          this.outgoing = Promise.resolve();
          this.onMessage = void 0;
          this.onClosePeer = void 0;
          this.onResume = void 0;
          this.onStatus = void 0;
        }
        var _proto2 = PublicHost.prototype;
        _proto2.start = /*#__PURE__*/function () {
          var _start2 = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee2(_directory) {
            var _globalThis$crypto,
              _this3 = this;
            var code, i;
            return _regeneratorRuntime().wrap(function _callee2$(_context2) {
              while (1) switch (_context2.prev = _context2.next) {
                case 0:
                  if ((_globalThis$crypto = globalThis.crypto) != null && _globalThis$crypto.subtle) {
                    _context2.next = 2;
                    break;
                  }
                  throw Error('此设备不支持安全联机，请更新系统 WebView');
                case 2:
                  code = '';
                  i = 0;
                case 4:
                  if (!(i < 5)) {
                    _context2.next = 14;
                    break;
                  }
                  code = String(100000 + Math.floor(Math.random() * 900000));
                  _context2.next = 8;
                  return findRoom(code);
                case 8:
                  if (_context2.sent) {
                    _context2.next = 10;
                    break;
                  }
                  return _context2.abrupt("break", 14);
                case 10:
                  code = '';
                case 11:
                  i++;
                  _context2.next = 4;
                  break;
                case 14:
                  if (code) {
                    _context2.next = 16;
                    break;
                  }
                  throw Error('房间分配繁忙，请重试');
                case 16:
                  _context2.next = 18;
                  return pair();
                case 18:
                  this.keys = _context2.sent;
                  _context2.t0 = code;
                  _context2.t1 = random();
                  _context2.next = 23;
                  return crypto.subtle.exportKey('jwk', this.keys.publicKey);
                case 23:
                  _context2.t2 = _context2.sent;
                  _context2.t3 = Date.now();
                  this.descriptor = {
                    version: 2,
                    code: _context2.t0,
                    session: _context2.t1,
                    pub: _context2.t2,
                    time: _context2.t3
                  };
                  _context2.next = 28;
                  return this.open();
                case 28:
                  this.timer = setInterval(function () {
                    _this3.announce();
                    for (var _iterator2 = _createForOfIteratorHelperLoose(_this3.peers), _step2; !(_step2 = _iterator2()).done;) {
                      var _step2$value = _step2.value,
                        _id2 = _step2$value[0],
                        p = _step2$value[1];
                      if (Date.now() - p.last > 25000) {
                        _this3.peers["delete"](_id2);
                        _this3.onClosePeer == null || _this3.onClosePeer(_id2);
                      }
                    }
                  }, 5000);
                  return _context2.abrupt("return", {
                    code: code,
                    key: random(32),
                    peers: []
                  });
                case 30:
                case "end":
                  return _context2.stop();
              }
            }, _callee2, this);
          }));
          function start(_x9) {
            return _start2.apply(this, arguments);
          }
          return start;
        }();
        _proto2.announce = function announce() {
          var _this$bus;
          this.descriptor.time = Date.now();
          (_this$bus = this.bus) == null || _this$bus.publish(ROOT + 'room/' + this.descriptor.code, JSON.stringify(this.descriptor), true);
        };
        _proto2.open = /*#__PURE__*/function () {
          var _open = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee3() {
            var _this4 = this,
              _this$onStatus,
              _this$onResume;
            var bus;
            return _regeneratorRuntime().wrap(function _callee3$(_context3) {
              while (1) switch (_context3.prev = _context3.next) {
                case 0:
                  bus = new PublicBus();
                  this.bus = bus;
                  bus.onMessage = function (_t, s) {
                    _this4.incoming = _this4.incoming.then(function () {
                      return _this4.receive(s);
                    })["catch"](function () {});
                  };
                  bus.onClose = function () {
                    _this4.onStatus == null || _this4.onStatus(false);
                    if (!_this4.stopped) _this4.retry = setTimeout(function () {
                      void _this4.open()["catch"](function () {});
                    }, 2000);
                  };
                  _context3.next = 6;
                  return bus.start(ROOT + 'room/' + this.descriptor.code);
                case 6:
                  _context3.next = 8;
                  return bus.subscribe(this.base + 'in');
                case 8:
                  this.announce();
                  (_this$onStatus = this.onStatus) == null || _this$onStatus.call(this, true);
                  (_this$onResume = this.onResume) == null || _this$onResume.call(this, Array.from(this.peers.keys()));
                case 11:
                case "end":
                  return _context3.stop();
              }
            }, _callee3, this);
          }));
          function open() {
            return _open.apply(this, arguments);
          }
          return open;
        }();
        _proto2.receive = /*#__PURE__*/function () {
          var _receive = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee4(raw) {
            var _this$onMessage;
            var m, p, data, _this$onClosePeer;
            return _regeneratorRuntime().wrap(function _callee4$(_context4) {
              while (1) switch (_context4.prev = _context4.next) {
                case 0:
                  if (!(raw.length > 16000)) {
                    _context4.next = 2;
                    break;
                  }
                  return _context4.abrupt("return");
                case 2:
                  m = JSON.parse(raw);
                  if (/^[a-f0-9]{32}$/.test(m.id)) {
                    _context4.next = 5;
                    break;
                  }
                  return _context4.abrupt("return");
                case 5:
                  p = this.peers.get(m.id);
                  if (p) {
                    _context4.next = 14;
                    break;
                  }
                  if (!(this.peers.size >= 32 || !m.pub)) {
                    _context4.next = 9;
                    break;
                  }
                  return _context4.abrupt("return");
                case 9:
                  _context4.next = 11;
                  return keyFor(this.keys.privateKey, m.pub);
                case 11:
                  _context4.t0 = _context4.sent;
                  _context4.t1 = Date.now();
                  p = {
                    key: _context4.t0,
                    last: _context4.t1,
                    received: 0,
                    sent: 0
                  };
                case 14:
                  _context4.next = 16;
                  return decrypt(p.key, m);
                case 16:
                  data = _context4.sent;
                  if (!(!Number.isSafeInteger(data.seq) || data.seq <= p.received || typeof data.raw !== 'string')) {
                    _context4.next = 19;
                    break;
                  }
                  return _context4.abrupt("return");
                case 19:
                  p.last = Date.now();
                  p.received = data.seq;
                  this.peers.set(m.id, p);
                  if (data.raw === '__close') {
                    this.peers["delete"](m.id);
                    (_this$onClosePeer = this.onClosePeer) == null || _this$onClosePeer.call(this, m.id);
                  } else (_this$onMessage = this.onMessage) == null || _this$onMessage.call(this, m.id, data.raw);
                case 23:
                case "end":
                  return _context4.stop();
              }
            }, _callee4, this);
          }));
          function receive(_x10) {
            return _receive.apply(this, arguments);
          }
          return receive;
        }();
        _proto2.send = function send(id, data) {
          var _this5 = this;
          var p = this.peers.get(id);
          if (!p) return;
          var seq = ++p.sent;
          this.outgoing = this.outgoing.then( /*#__PURE__*/_asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee5() {
            var _this5$bus;
            var e;
            return _regeneratorRuntime().wrap(function _callee5$(_context5) {
              while (1) switch (_context5.prev = _context5.next) {
                case 0:
                  _context5.next = 2;
                  return encrypt(p.key, {
                    seq: seq,
                    raw: JSON.stringify(data)
                  });
                case 2:
                  e = _context5.sent;
                  (_this5$bus = _this5.bus) == null || _this5$bus.publish(_this5.base + 'out/' + id, JSON.stringify(_extends({
                    id: id
                  }, e)));
                case 4:
                case "end":
                  return _context5.stop();
              }
            }, _callee5);
          })))["catch"](function () {});
        };
        _proto2.stop = function stop() {
          var _this$bus2, _this$descriptor, _this$bus3;
          this.stopped = true;
          clearInterval(this.timer);
          clearTimeout(this.retry);
          (_this$bus2 = this.bus) == null || _this$bus2.publish(ROOT + 'room/' + ((_this$descriptor = this.descriptor) == null ? void 0 : _this$descriptor.code), '', true);
          (_this$bus3 = this.bus) == null || _this$bus3.stop();
        };
        _createClass(PublicHost, [{
          key: "base",
          get: function get() {
            return ROOT + this.descriptor.code + '/' + this.descriptor.session + '/';
          }
        }]);
        return PublicHost;
      }());

      /** WebSocket 形状的加密连接，供现有重连、座位凭证与消息处理代码复用。 */
      var PublicSocket = exports('PublicSocket', /*#__PURE__*/function () {
        function PublicSocket(code, expectedIdentity, hostDescriptor) {
          var _this6 = this;
          this.expectedIdentity = expectedIdentity;
          this.hostDescriptor = hostDescriptor;
          this.roomIdentity = '';
          this.permanentFailure = '';
          this.readyState = 0;
          this.onopen = void 0;
          this.onmessage = void 0;
          this.onclose = void 0;
          this.onerror = void 0;
          this.bus = void 0;
          this.id = random();
          this.pub = void 0;
          this.key = void 0;
          this.base = '';
          this.seq = 0;
          this.received = 0;
          this.outgoing = Promise.resolve();
          this.incoming = Promise.resolve();
          void this.open(code)["catch"](function () {
            if (_this6.readyState === 3) return;
            _this6.onerror == null || _this6.onerror();
            _this6.close();
          });
        }
        var _proto3 = PublicSocket.prototype;
        PublicSocket.requireSecureContext = function () {
          if (globalThis.crypto && globalThis.crypto.subtle) return;
          var link = typeof document !== 'undefined' && document.getElementById('mahjongSecurePlay');
          if (link && location.origin === 'http://117.131.156.77:11060') link.hidden = false;
          throw Error('公共房间需要 HTTPS 安全连接。请从安全网址打开后再加入。');
        };
        PublicSocket.roomIdentity = function (code, room) {
          var key = room && room.pub;
          if (!room || room.code !== code || room.version !== 2 || !/^[a-f0-9]{32}$/.test(room.session) ||
              !key || key.kty !== 'EC' || key.crv !== 'P-256' ||
              !/^[A-Za-z0-9_-]{43}$/.test(key.x) || !/^[A-Za-z0-9_-]{43}$/.test(key.y)) return '';
          return [code, room.session, key.x, key.y].join(':');
        };
        _proto3.open = /*#__PURE__*/function () {
          var _open2 = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee7(code) {
            var _this7 = this,
              _this$onopen;
            var d, keys, bus;
            return _regeneratorRuntime().wrap(function _callee7$(_context7) {
              while (1) switch (_context7.prev = _context7.next) {
                case 0:
                  _context7.next = 2;
                  return this.hostDescriptor || findRoom(code);
                case 2:
                  d = _context7.sent;
                  if (!(this.readyState === 3)) {
                    _context7.next = 5;
                    break;
                  }
                  return _context7.abrupt("return");
                case 5:
                  if (d) {
                    _context7.next = 7;
                    break;
                  }
                  throw Error('房间不存在或房主已离线');
                case 7:
                  this.roomIdentity = PublicSocket.roomIdentity(code, d);
                  if (!this.roomIdentity || (this.expectedIdentity && this.roomIdentity !== this.expectedIdentity)) {
                    this.permanentFailure = '房间身份已变化，旧座位已停止重连。请重新确认房间号。';
                    throw Error(this.permanentFailure);
                  }
                  _context7.next = 9;
                  return pair();
                case 9:
                  keys = _context7.sent;
                  _context7.next = 12;
                  return crypto.subtle.exportKey('jwk', keys.publicKey);
                case 12:
                  this.pub = _context7.sent;
                  _context7.next = 15;
                  return keyFor(keys.privateKey, d.pub);
                case 15:
                  this.key = _context7.sent;
                  this.base = ROOT + code + '/' + d.session + '/';
                  bus = new PublicBus();
                  this.bus = bus;
                  bus.onClose = function () {
                    return _this7.close();
                  };
                  bus.onMessage = function (_t, raw) {
                    _this7.incoming = _this7.incoming.then( /*#__PURE__*/_asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee6() {
                      var m;
                      return _regeneratorRuntime().wrap(function _callee6$(_context6) {
                        while (1) switch (_context6.prev = _context6.next) {
                          case 0:
                            _context6.next = 2;
                            return decrypt(_this7.key, JSON.parse(raw));
                          case 2:
                            m = _context6.sent;
                            if (!(m.seq <= _this7.received)) {
                              _context6.next = 5;
                              break;
                            }
                            return _context6.abrupt("return");
                          case 5:
                            _this7.received = m.seq;
                            if (_this7.readyState === 1) _this7.onmessage == null || _this7.onmessage({
                              data: m.raw
                            });
                          case 7:
                          case "end":
                            return _context6.stop();
                        }
                      }, _callee6);
                    })))["catch"](function () {});
                  };
                  _context7.next = 23;
                  return bus.start();
                case 23:
                  _context7.next = 25;
                  return bus.subscribe(this.base + 'out/' + this.id);
                case 25:
                  if (!(this.readyState === 3)) {
                    _context7.next = 28;
                    break;
                  }
                  bus.stop();
                  return _context7.abrupt("return");
                case 28:
                  this.readyState = 1;
                  (_this$onopen = this.onopen) == null || _this$onopen.call(this);
                case 30:
                case "end":
                  return _context7.stop();
              }
            }, _callee7, this);
          }));
          function open(_x11) {
            return _open2.apply(this, arguments);
          }
          return open;
        }();
        _proto3.send = function send(raw) {
          var _this8 = this;
          if (this.readyState !== 1) return;
          var seq = ++this.seq;
          this.outgoing = this.outgoing.then( /*#__PURE__*/_asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee8() {
            var _this8$bus;
            var e;
            return _regeneratorRuntime().wrap(function _callee8$(_context8) {
              while (1) switch (_context8.prev = _context8.next) {
                case 0:
                  _context8.next = 2;
                  return encrypt(_this8.key, {
                    seq: seq,
                    raw: raw
                  });
                case 2:
                  e = _context8.sent;
                  (_this8$bus = _this8.bus) == null || _this8$bus.publish(_this8.base + 'in', JSON.stringify(_extends({
                    id: _this8.id,
                    pub: _this8.pub
                  }, e)));
                case 4:
                case "end":
                  return _context8.stop();
              }
            }, _callee8);
          })))["catch"](function () {
            return _this8.close();
          });
        };
        _proto3.close = function close() {
          var _this$bus4, _this$onclose;
          if (this.readyState === 3) return;
          this.readyState = 3;
          (_this$bus4 = this.bus) == null || _this$bus4.stop();
          (_this$onclose = this.onclose) == null || _this$onclose.call(this);
        };
        return PublicSocket;
      }());
      cclegacy._RF.pop();
    }
  };
});

System.register("chunks:///_virtual/RelayHost.ts", ['cc'], function (exports) {
  var cclegacy;
  return {
    setters: [function (module) {
      cclegacy = module.cclegacy;
    }],
    execute: function () {
      cclegacy._RF.push({}, "da3c8hdjx39b+6xYEJbKOCk", "RelayHost", undefined);
      /** 互联网房主传输：只需主动连接公网 WSS，不要求手机有公网入站地址。 */
      var RelayHost = exports('RelayHost', /*#__PURE__*/function () {
        function RelayHost() {
          this.ws = void 0;
          this.code = '';
          this.key = '';
          this.closing = false;
          this.endpoint = '';
          this.heartbeat = void 0;
          this.retry = void 0;
          this.received = 0;
          this.onMessage = void 0;
          this.onClosePeer = void 0;
          this.onResume = void 0;
          this.onStatus = void 0;
        }
        var _proto = RelayHost.prototype;
        _proto.start = function start(directory) {
          var base = directory.trim().replace(/\/$/, '');
          if (!/^https?:\/\/[^/?#\s]+$/.test(base)) throw Error('请输入完整的服务器地址，例如 https://mj.example.com');
          this.endpoint = base.replace(/^http/, 'ws') + '/host';
          return this.open(true);
        };
        _proto.open = function open(initial) {
          var _this = this;
          return new Promise(function (resolve, reject) {
            if (_this.closing) {
              reject(Error('房间已关闭'));
              return;
            }
            var ws = new WebSocket(_this.endpoint);
            _this.ws = ws;
            var settled = false;
            var timeout = setTimeout(function () {
              ws.close();
              if (!settled) {
                settled = true;
                reject(Error('公网服务连接超时'));
              }
            }, 12000);
            ws.onopen = function () {
              _this.received = Date.now();
              _this.write(_this.code ? {
                type: 'host_resume',
                code: _this.code,
                key: _this.key
              } : {
                type: 'host_create'
              });
            };
            ws.onmessage = function (event) {
              if (_this.ws !== ws) return;
              _this.received = Date.now();
              try {
                var m = JSON.parse(String(event.data));
                if (m.type === 'host_ready') {
                  _this.code = m.code;
                  _this.key = m.key;
                  clearTimeout(timeout);
                  settled = true;
                  resolve(m);
                  _this.onStatus == null || _this.onStatus(true);
                  if (!initial) _this.onResume == null || _this.onResume(m.peers);
                } else if (m.type === 'peer_message') _this.onMessage == null || _this.onMessage(m.id, m.data);else if (m.type === 'peer_close') _this.onClosePeer == null || _this.onClosePeer(m.id);else if (m.type === 'error' && !settled) {
                  clearTimeout(timeout);
                  settled = true;
                  reject(Error(m.message));
                  ws.close();
                }
              } catch (_unused) {
                if (!settled) {
                  settled = true;
                  reject(Error('公网服务响应格式错误'));
                  ws.close();
                }
              }
            };
            ws.onerror = function () {};
            ws.onclose = function () {
              clearTimeout(timeout);
              if (_this.ws !== ws) return;
              _this.onStatus == null || _this.onStatus(false);
              if (!settled) {
                settled = true;
                reject(Error('无法连接公网房间服务'));
              }
              if (_this.code && !_this.closing) _this.retry = setTimeout(function () {
                void _this.open(false)["catch"](function () {});
              }, 2000);
            };
            if (!_this.heartbeat) _this.heartbeat = setInterval(function () {
              var _this$ws;
              if (_this.closing) return;
              if (Date.now() - _this.received > 20000) (_this$ws = _this.ws) == null || _this$ws.close();else _this.write({
                type: 'host_ping'
              });
            }, 5000);
          });
        };
        _proto.write = function write(data) {
          var _this$ws2;
          if (((_this$ws2 = this.ws) == null ? void 0 : _this$ws2.readyState) === WebSocket.OPEN) this.ws.send(JSON.stringify(data));
        };
        _proto.send = function send(id, data) {
          this.write({
            type: 'send',
            id: id,
            data: JSON.stringify(data)
          });
        };
        _proto.stop = function stop() {
          var _this$ws3;
          this.closing = true;
          clearTimeout(this.retry);
          clearInterval(this.heartbeat);
          this.write({
            type: 'host_close'
          });
          (_this$ws3 = this.ws) == null || _this$ws3.close();
        };
        return RelayHost;
      }());
      cclegacy._RF.pop();
    }
  };
});

System.register("chunks:///_virtual/Room.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './Game.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, cclegacy, Game;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      cclegacy = module.cclegacy;
    }, function (module) {
      Game = module.Game;
    }],
    execute: function () {
      cclegacy._RF.push({}, "de258goeS5DlZ5UZ535uxHE", "Room", undefined);
      /** 连接层无关的房间，可复用在 Node 与 Cocos 原生房主。 */
      var Room = exports('Room', /*#__PURE__*/function () {
        function Room(code, ownerKey, send, id, random, now) {
          if (random === void 0) {
            random = Math.random;
          }
          if (now === void 0) {
            now = Date.now;
          }
          this.members = [null, null, null, null];
          this.game = void 0;
          this.links = new Map();
          this.rates = new Map();
          this.chat = [];
          this.code = code;
          this.ownerKey = ownerKey;
          this.send = send;
          this.id = id;
          this.random = random;
          this.now = now;
        }
        var _proto = Room.prototype;
        _proto.receive = function receive(connection, raw) {
          try {
            if (raw.length > 4096) throw Error('消息过长');
            var r = this.rates.get(connection);
            if (!r || this.now() - r.time > 1000) this.rates.set(connection, {
              time: this.now(),
              count: 1
            });else if (++r.count > 30) throw Error('操作过快');
            var msg = JSON.parse(raw);
            if (!msg || typeof msg !== 'object') throw Error('消息格式错误');
            if (msg.type === 'join') {
              if (this.links.has(connection)) throw Error('已经加入房间');
              if (msg.code !== this.code) throw Error('房间号错误');
              var seat = typeof msg.token === 'string' && msg.token ? this.members.findIndex(function (p) {
                return (p == null ? void 0 : p.token) === msg.token;
              }) : -1;
              if (seat < 0) {
                if (msg.token) throw Error('重连凭证失效，请清除旧房间记录');
                if (this.game && this.game.phase !== 'over') throw Error('本局已开始，无法加入新玩家');
                seat = msg.ownerKey === this.ownerKey ? 0 : this.members.findIndex(function (p, i) {
                  return i > 0 && p === null;
                });
                if (seat < 0 || this.members[seat]) throw Error('房间已满');
                var nick = typeof msg.nick === 'string' ? msg.nick.trim().slice(0, 12) : '';
                this.members[seat] = {
                  token: this.id(),
                  nick: nick || "\u724C\u53CB" + (seat + 1),
                  online: true
                };
              }
              var member = this.members[seat];
              if (member.connection) {
                this.links["delete"](member.connection);
                this.send(member.connection, {
                  type: 'replaced',
                  message: '此座位已在新连接恢复'
                });
              }
              member.connection = connection;
              member.online = true;
              this.links.set(connection, seat);
              this.send(connection, {
                type: 'welcome',
                token: member.token,
                seat: seat,
                code: this.code
              });
            } else {
              var _seat = this.links.get(connection);
              if (_seat === undefined) throw Error('请先加入房间');
              if (msg.type === 'start') {
                if (_seat !== 0) throw Error('只有房主可以开局');
                if (this.game && this.game.phase !== 'over') throw Error('本局尚未结束');
                if (this.members.some(function (p) {
                  return !(p != null && p.online);
                })) throw Error('需要四人在线');
                this.game = new Game(this.random, this.now);
              } else if (msg.type === 'action') {
                if (!this.game) throw Error('尚未开局');
                if (msg.revision !== this.game.revision) throw Error('牌桌已更新，请重新操作');
                this.game.act(_seat, msg.action);
              } else if (msg.type === 'chat') {
                if (typeof msg.text !== 'string' || !msg.text.trim()) throw Error('请输入聊天内容');
                this.chat.push({
                  nick: this.members[_seat].nick,
                  text: msg.text.trim().slice(0, 80)
                });
                this.chat = this.chat.slice(-8);
              } else if (msg.type === 'leave') {
                if (this.game && this.game.phase !== 'over') throw Error('对局中离线会保留座位，可重连');
                if (_seat === 0) throw Error('房主请使用关闭房间');
                this.members[_seat] = null;
                this.links["delete"](connection);
                this.send(connection, {
                  type: 'left'
                });
              } else if (msg.type !== 'sync' && msg.type !== 'ping') throw Error('未知消息');
            }
            this.broadcast();
          } catch (e) {
            this.send(connection, {
              type: 'error',
              message: e instanceof Error ? e.message : '请求失败'
            });
          }
        };
        _proto.disconnect = function disconnect(connection) {
          var _this$members$seat;
          var seat = this.links.get(connection);
          this.links["delete"](connection);
          this.rates["delete"](connection);
          if (seat !== undefined && ((_this$members$seat = this.members[seat]) == null ? void 0 : _this$members$seat.connection) === connection) {
            this.members[seat].online = false;
            this.members[seat].connection = undefined;
            this.broadcast();
          }
        };
        _proto.tick = function tick() {
          var _this$game, _this$game2, _this$game3;
          var before = (_this$game = this.game) == null ? void 0 : _this$game.revision;
          (_this$game2 = this.game) == null || _this$game2.tick();
          if (before !== ((_this$game3 = this.game) == null ? void 0 : _this$game3.revision)) this.broadcast();
        };
        _proto.broadcast = function broadcast() {
          for (var _iterator = _createForOfIteratorHelperLoose(this.links), _step; !(_step = _iterator()).done;) {
            var _step$value = _step.value,
              connection = _step$value[0],
              seat = _step$value[1];
            this.send(connection, {
              type: 'state',
              state: this.view(seat)
            });
          }
        };
        _proto.view = function view(seat) {
          var _this$game4;
          return {
            code: this.code,
            seat: seat,
            members: this.members.map(function (p) {
              return p ? {
                nick: p.nick,
                online: p.online
              } : null;
            }),
            game: (_this$game4 = this.game) == null ? void 0 : _this$game4.view(seat),
            chat: this.chat,
            serverTime: this.now()
          };
        };
        return Room;
      }());
      cclegacy._RF.pop();
    }
  };
});

System.register("chunks:///_virtual/Table.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './NetworkManager.ts', './Tiles.ts', './UI.ts'], function (exports) {
  var _inheritsLoose, cclegacy, _decorator, Graphics, Color, director, Component, NetworkManager, tileName, root, box, palette, node, text, input, button, clear, tile;
  return {
    setters: [function (module) {
      _inheritsLoose = module.inheritsLoose;
    }, function (module) {
      cclegacy = module.cclegacy;
      _decorator = module._decorator;
      Graphics = module.Graphics;
      Color = module.Color;
      director = module.director;
      Component = module.Component;
    }, function (module) {
      NetworkManager = module.NetworkManager;
    }, function (module) {
      tileName = module.tileName;
    }, function (module) {
      root = module.root;
      box = module.box;
      palette = module.palette;
      node = module.node;
      text = module.text;
      input = module.input;
      button = module.button;
      clear = module.clear;
      tile = module.tile;
    }],
    execute: function () {
      var _dec, _class;
      cclegacy._RF.push({}, "a96de2xJ0iGm8GgxpLjN3sw", "Table", undefined);
      var ccclass = _decorator.ccclass;
      var Table = exports('Table', (_dec = ccclass('Table'), _dec(_class = /*#__PURE__*/function (_Component) {
        _inheritsLoose(Table, _Component);
        function Table() {
          var _this;
          for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) {
            args[_key] = arguments[_key];
          }
          _this = _Component.call.apply(_Component, [this].concat(args)) || this;
          _this.net = NetworkManager.instance;
          _this.board = void 0;
          _this.message = void 0;
          _this.timer = void 0;
          _this.chat = void 0;
          return _this;
        }
        var _proto = Table.prototype;
        _proto.onLoad = function onLoad() {
          var _this2 = this;
          var r = root(this.node);
          box(r, -105, 0, 1010, 640, palette.felt, 35);
          // 细密交错短线营造绒布质感，不需要外部图片资源。
          var texture = node(r, 'FeltTexture', 0, 0, 1280, 720).addComponent(Graphics);
          texture.fillColor = new Color().fromHEX('#246650');
          for (var y = -290; y < 300; y += 24) for (var x = -570; x < 365; x += 24) texture.circle(x + (y % 48 ? 6 : 0), y, 0.5);
          texture.fill();
          this.board = node(r, 'Board', -105, 0, 1010, 640);
          box(r, 510, 0, 230, 640);
          text(r, '青竹 · 牌友', 510, 285, 24, palette.gold, 220);
          this.timer = text(r, '', 510, 230, 19, palette.cream, 220, 65);
          this.chat = text(r, '', 510, 35, 16, palette.muted, 210, 300);
          var chatInput = input(r, '说点什么', '', 510, -170, 210);
          chatInput.maxLength = 80;
          button(r, '发送', 510, -225, 210, function () {
            _this2.net.send({
              type: 'chat',
              text: chatInput.string
            });
            chatInput.string = '';
          });
          button(r, '回到大厅', 510, -285, 210, function () {
            _this2.net.stayInLobby = true;
            director.loadScene('Lobby');
          });
          this.message = text(r, '', -105, -342, 17, palette.gold, 1000, 30);
          this.net.onChange = function () {
            return _this2.render();
          };
          this.net.onError = function (m) {
            return _this2.message.string = m;
          };
          this.render();
        };
        _proto.update = function update() {
          this.timer.string = this.net.status + "\n" + this.net.seconds() + " \u79D2";
        };
        _proto.render = function render() {
          var _s$members$g$turn,
            _this3 = this;
          var s = this.net.state,
            g = s == null ? void 0 : s.game;
          if (!s || !g) {
            director.loadScene('Lobby');
            return;
          }
          clear(this.board);
          var b = this.board;
          text(b, "\u623F\u95F4 " + s.code + "  \xB7  \u4F59\u724C " + g.left, 0, 45, 22, palette.gold, 400);
          text(b, g.phase === 'claim' ? "\u7B49\u5F85\u54CD\u5E94\uFF1A" + tileName(g.pending.tile) : g.phase === 'over' ? '本局结束' : ((_s$members$g$turn = s.members[g.turn]) == null ? void 0 : _s$members$g$turn.nick) + " \u51FA\u724C", 0, 5, 19, palette.muted, 400);
          var places = [[0, -205], [365, 40], [0, 260], [-365, 40]];
          var _loop = function _loop() {
            var seat = (s.seat + rel) % 4,
              p = g.players[seat],
              member = s.members[seat];
            var _places$rel = places[rel],
              x = _places$rel[0],
              y = _places$rel[1];
            box(b, x, y, rel % 2 ? 150 : 300, 38, g.turn === seat ? '#916D35' : palette.panel, 8);
            box(b, x + (rel % 2 ? 0 : -180), y + (rel % 2 ? 48 : 0), 36, 36, palette.gold, 18);
            text(b, member.nick.slice(0, 1), x + (rel % 2 ? 0 : -180), y + (rel % 2 ? 48 : 0), 20, palette.bg, 34, 34);
            text(b, ['东', '南', '西', '北'][seat] + " \xB7 " + member.nick + (member.online ? '' : '（离线）'), x, y, 18, palette.cream, rel % 2 ? 145 : 290, 36);
            if (rel === 0) {
              var width = Math.min(47, 650 / p.hand.length);
              p.hand.forEach(function (t, i) {
                return tile(b, t, tileName(t), (i - (p.hand.length - 1) / 2) * width, -265, width - 3, 66, function () {
                  return _this3.net.action({
                    kind: 'discard',
                    tile: t
                  });
                });
              });
            } else {
              for (var i = 0; i < p.count; i++) {
                var t = g.phase === 'over' ? p.hand[i] : -1;
                tile(b, t, t < 0 ? '竹' : tileName(t), rel === 2 ? (i - (p.count - 1) / 2) * 30 : rel === 1 ? 465 : -465, rel === 2 ? 208 : 185 - i * 21, rel === 2 ? 27 : 34, rel === 2 ? 40 : 20);
              }
            }
            // 每人一块河牌区，已被吃碰杠的弃牌由状态机从河中移走。
            var origins = [[0, -95], [210, 80], [0, 140], [-210, 80]];
            var _origins$rel = origins[rel],
              rx = _origins$rel[0],
              ry = _origins$rel[1];
            p.river.forEach(function (t, i) {
              return tile(b, t, tileName(t), rx + (i % 8 - 3.5) * 25, ry - Math.floor(i / 8) * 34, 23, 31);
            });
            var meldText = p.melds.map(function (m) {
              return (m.kind === 'anGang' ? '暗杠' : m.kind === 'gang' ? '杠' : m.kind === 'peng' ? '碰' : '吃') + " " + m.tiles.map(function (t) {
                return t < 0 ? '■' : tileName(t);
              }).join('');
            }).join('  ');
            text(b, meldText, rel % 2 ? x : 0, rel === 0 ? -170 : rel === 2 ? 305 : -130, 13, palette.gold, rel % 2 ? 150 : 680, rel % 2 ? 100 : 32);
          };
          for (var rel = 0; rel < 4; rel++) {
            _loop();
          }
          var a = g.actions.filter(function (a) {
            return a.kind !== 'discard';
          });
          a.forEach(function (action, i) {
            var name = {
              hu: '胡',
              peng: '碰',
              chi: '吃',
              gang: '明杠',
              anGang: '暗杠',
              buGang: '补杠',
              pass: '过'
            }[action.kind];
            var detail = action.tiles ? action.tiles.map(tileName).join('') : action.tile !== undefined ? tileName(action.tile) : '';
            button(b, name + detail, (i - (a.length - 1) / 2) * 110, -35, 104, function () {
              return _this3.net.action(action);
            });
          });
          if (g.result) {
            var _s$members$win;
            var win = g.result.winner;
            box(b, 0, 40, 600, 190, palette.bg);
            text(b, win < 0 ? '流局' : ((_s$members$win = s.members[win]) == null ? void 0 : _s$members$win.nick) + " " + (g.result.from === win ? '自摸' : '胡牌'), 0, 95, 32, palette.gold);
            text(b, g.result.scores.map(function (n, i) {
              var _s$members$i;
              return ((_s$members$i = s.members[i]) == null ? void 0 : _s$members$i.nick) + ": " + (n > 0 ? '+' : '') + n;
            }).join('  '), 0, 40, 18, palette.cream, 570);
            button(b, s.seat === 0 ? '再来一局' : '等待房主开始下一局', 0, -15, 260, function () {
              return _this3.net.send({
                type: 'start'
              });
            });
          }
          this.chat.string = s.chat.map(function (c) {
            return c.nick + "\uFF1A" + c.text;
          }).join('\n');
        };
        _proto.onDestroy = function onDestroy() {
          this.net.onChange = undefined;
          this.net.onError = undefined;
        };
        return Table;
      }(Component)) || _class));
      cclegacy._RF.pop();
    }
  };
});

System.register("chunks:///_virtual/Tiles.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc'], function (exports) {
  var _createForOfIteratorHelperLoose, cclegacy;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      cclegacy = module.cclegacy;
    }],
    execute: function () {
      exports({
        chiOptions: chiOptions,
        counts: counts,
        isWin: isWin,
        makeWall: makeWall
      });
      cclegacy._RF.push({}, "242favkGclCxXuOdOCy2HS+", "Tiles", undefined);
      /** 0..8 万、9..17 筒、18..26 条、27..33 东南西北中发白。无花牌。 */
      var tileName = exports('tileName', function tileName(t) {
        return t < 27 ? "" + (t % 9 + 1) + ['万', '筒', '条'][Math.floor(t / 9)] : ['东', '南', '西', '北', '中', '发', '白'][t - 27];
      });
      function counts(tiles) {
        var c = Array(34).fill(0);
        for (var _iterator = _createForOfIteratorHelperLoose(tiles), _step; !(_step = _iterator()).done;) {
          var t = _step.value;
          if (!Number.isInteger(t) || t < 0 || t > 33) throw Error('非法牌');
          c[t]++;
        }
        return c;
      }
      /** 递归拆解刻子/顺子；字牌不能组成顺子。 */
      function meldable(c) {
        var i = c.findIndex(function (n) {
          return n > 0;
        });
        if (i < 0) return true;
        if (c[i] >= 3) {
          c[i] -= 3;
          var ok = meldable(c);
          c[i] += 3;
          if (ok) return true;
        }
        if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) {
          c[i]--;
          c[i + 1]--;
          c[i + 2]--;
          var _ok = meldable(c);
          c[i]++;
          c[i + 1]++;
          c[i + 2]++;
          if (_ok) return true;
        }
        return false;
      }
      function isWin(hand, melds) {
        if (melds === void 0) {
          melds = 0;
        }
        if (melds < 0 || melds > 4 || hand.length !== 14 - melds * 3) return false;
        var c = counts(hand);
        if (c.some(function (n) {
          return n > 4;
        })) return false;
        // 四张同牌视为两对，允许豪华七对，但此版本不加番。
        if (!melds && c.every(function (n) {
          return n % 2 === 0;
        })) return true;
        for (var i = 0; i < 34; i++) if (c[i] >= 2) {
          c[i] -= 2;
          var ok = meldable(c);
          c[i] += 2;
          if (ok) return true;
        }
        return false;
      }
      function chiOptions(hand, t) {
        if (t >= 27) return [];
        var c = counts(hand),
          out = [];
        for (var start = t - 2; start <= t; start++) {
          if (start < 0 || start % 9 > 6 || Math.floor(start / 9) !== Math.floor(t / 9)) continue;
          var need = [start, start + 1, start + 2].filter(function (n) {
            return n !== t;
          });
          if (need.every(function (n) {
            return c[n] > 0;
          })) out.push(need);
        }
        return out;
      }
      function makeWall(random) {
        var wall = Array.from({
          length: 136
        }, function (_, i) {
          return Math.floor(i / 4);
        });
        for (var i = wall.length - 1; i > 0; i--) {
          var j = Math.floor(random() * (i + 1));
          var _ref = [wall[j], wall[i]];
          wall[i] = _ref[0];
          wall[j] = _ref[1];
        }
        return wall;
      }
      cclegacy._RF.pop();
    }
  };
});

System.register("chunks:///_virtual/UI.ts", ['cc'], function (exports) {
  var cclegacy, setDisplayStats, view, ResolutionPolicy, Node, Layers, UITransform, Canvas, Camera, Color, Graphics, Label, Button, EditBox;
  return {
    setters: [function (module) {
      cclegacy = module.cclegacy;
      setDisplayStats = module.setDisplayStats;
      view = module.view;
      ResolutionPolicy = module.ResolutionPolicy;
      Node = module.Node;
      Layers = module.Layers;
      UITransform = module.UITransform;
      Canvas = module.Canvas;
      Camera = module.Camera;
      Color = module.Color;
      Graphics = module.Graphics;
      Label = module.Label;
      Button = module.Button;
      EditBox = module.EditBox;
    }],
    execute: function () {
      exports({
        box: box,
        button: button,
        clear: clear,
        input: input,
        node: node,
        root: root,
        text: text,
        tile: tile
      });
      cclegacy._RF.push({}, "7a0deWPj+uAb8gJrlm1ML5E", "UI", undefined);
      var palette = exports('palette', {
        bg: '#102B27',
        felt: '#175744',
        panel: '#103C32',
        gold: '#D9B879',
        cream: '#F3E8CF',
        muted: '#A8C6B5',
        red: '#B85E47'
      });
      function root(parent) {
        setDisplayStats(false);
        view.setDesignResolutionSize(1280, 720, ResolutionPolicy.SHOW_ALL);
        var n = new Node('Canvas');
        n.layer = Layers.Enum.UI_2D;
        parent.addChild(n);
        n.addComponent(UITransform).setContentSize(1280, 720);
        var c = n.addComponent(Canvas);
        var cn = new Node('Camera');
        n.addChild(cn);
        cn.setPosition(0, 0, 1000);
        var camera = cn.addComponent(Camera);
        camera.projection = Camera.ProjectionType.ORTHO;
        camera.orthoHeight = 360;
        camera.near = 0.1;
        camera.far = 2000;
        camera.visibility = Layers.Enum.UI_2D;
        camera.clearColor = new Color(16, 43, 39, 255);
        c.cameraComponent = camera;
        box(n, 0, 0, 1280, 720, palette.bg);
        return n;
      }
      function node(parent, name, x, y, w, h) {
        var n = new Node(name);
        n.layer = Layers.Enum.UI_2D;
        parent.addChild(n);
        n.setPosition(x, y);
        n.addComponent(UITransform).setContentSize(w, h);
        return n;
      }
      function box(parent, x, y, w, h, color, r) {
        if (color === void 0) {
          color = palette.panel;
        }
        if (r === void 0) {
          r = 12;
        }
        var n = node(parent, 'Panel', x, y, w, h);
        var g = n.addComponent(Graphics);
        g.fillColor = new Color().fromHEX(color);
        g.roundRect(-w / 2, -h / 2, w, h, r);
        g.fill();
        return n;
      }
      function text(parent, value, x, y, size, color, w, h) {
        if (size === void 0) {
          size = 22;
        }
        if (color === void 0) {
          color = palette.cream;
        }
        if (w === void 0) {
          w = 600;
        }
        if (h === void 0) {
          h = 40;
        }
        var n = node(parent, 'Text', x, y, w, h);
        var l = n.addComponent(Label);
        l.string = value;
        l.fontSize = size;
        l.lineHeight = size + 6;
        l.color = new Color().fromHEX(color);
        l.horizontalAlign = Label.HorizontalAlign.CENTER;
        l.verticalAlign = Label.VerticalAlign.CENTER;
        l.overflow = Label.Overflow.SHRINK;
        return l;
      }
      function button(parent, value, x, y, w, run, color) {
        if (color === void 0) {
          color = palette.gold;
        }
        var n = box(parent, x, y, w, 42, color, 7);
        n.addComponent(Button);
        text(n, value, 0, 0, 18, palette.bg, w - 8, 38);
        n.on(Node.EventType.TOUCH_END, function (e) {
          e.propagationStopped = true;
          run();
        });
        return n;
      }
      function input(parent, placeholder, value, x, y, w) {
        if (w === void 0) {
          w = 340;
        }
        var n = box(parent, x, y, w, 44, '#234A40', 6);
        n.active = false;
        var edit = n.addComponent(EditBox);
        var label = text(n, value, 0, 0, 18, palette.cream, w - 20, 42);
        var hint = text(n, placeholder, 0, 0, 18, palette.muted, w - 20, 42);
        for (var _i = 0, _arr = [label, hint]; _i < _arr.length; _i++) {
          var l = _arr[_i];
          l.node.getComponent(UITransform).setAnchorPoint(0, 1);
          l.horizontalAlign = Label.HorizontalAlign.LEFT;
          l.verticalAlign = Label.VerticalAlign.CENTER;
        }
        edit.textLabel = label;
        edit.placeholderLabel = hint;
        edit.inputMode = EditBox.InputMode.SINGLE_LINE;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        hint.verticalAlign = Label.VerticalAlign.CENTER;
        for (var _i2 = 0, _arr2 = [].concat(n.children); _i2 < _arr2.length; _i2++) {
          var child = _arr2[_i2];
          if (child.name === 'TEXT_LABEL' || child.name === 'PLACEHOLDER_LABEL') {
            child.removeFromParent();
            child.destroy();
          }
        }
        edit.maxLength = 160;
        edit.string = value;
        edit.placeholder = placeholder;
        n.active = true;
        return edit;
      }
      function clear(n) {
        for (var _i3 = 0, _arr3 = [].concat(n.children); _i3 < _arr3.length; _i3++) {
          var child = _arr3[_i3];
          child.removeFromParent();
          child.destroy();
        }
      }
      function tile(parent, t, name, x, y, w, h, click) {
        if (w === void 0) {
          w = 42;
        }
        if (h === void 0) {
          h = 58;
        }
        var n = box(parent, x, y, w, h, t < 0 ? '#347563' : palette.cream, 5);
        text(n, name, 0, 0, w < 32 ? 14 : 20, t < 0 ? palette.gold : t >= 27 ? palette.red : '#214B3B', w - 2, h - 4);
        if (click) {
          n.addComponent(Button);
          n.on(Node.EventType.TOUCH_END, click);
        }
        return n;
      }
      cclegacy._RF.pop();
    }
  };
});

(function(r) {
  r('virtual:///prerequisite-imports/main', 'chunks:///_virtual/main'); 
})(function(mid, cid) {
    System.register(mid, [cid], function (_export, _context) {
    return {
        setters: [function(_m) {
            var _exportObj = {};

            for (var _key in _m) {
              if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _m[_key];
            }
      
            _export(_exportObj);
        }],
        execute: function () { }
    };
    });
});
