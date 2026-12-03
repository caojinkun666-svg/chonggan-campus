System.register(["./application.js"], function (_export, _context) {
  "use strict";

  var Application, application;
  function topLevelImport(url) {
    return System["import"](url);
  }
  return {
    setters: [function (_applicationJs) {
      Application = _applicationJs.Application;
    }],
    execute: function () {
      application = new Application();
      topLevelImport('cc').then(function (engine) {
        var checkReady=function(){var scene=engine.director&&engine.director.getScene();if(scene&&scene.children.length){var loading=document.getElementById('mahjongLoading');if(loading)loading.remove()}else if(document.getElementById('mahjongLoading'))setTimeout(checkReady,150)};setTimeout(checkReady,150);return application.init(engine);
      }).then(function () {
        return application.start();
      })["catch"](function (err) {
        console.error(err);var loading=document.getElementById('mahjongLoading');if(loading){loading.textContent='游戏加载未完成，请刷新重试；也可以下载完整 Windows 包。'}
      });
    }
  };
});