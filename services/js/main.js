/* ==========================================================================
   Reboot 技术工作室 · 官网交互脚本
   纯原生 ES6+，无任何外部依赖
   ========================================================================== */
(function () {
  'use strict';

  var WECHAT_ID = 'reb00t2030';

  /* ---------- 工具函数 ---------- */
  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  /* 供其它模块调用的收起移动端菜单方法（初始化后赋值） */
  var closeMobileMenu = function () {};

  /* Toast 提示 */
  var toastTimer = null;
  function showToast(message, type) {
    var toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = 'toast show' + (type ? ' ' + type : '');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('show');
    }, 2600);
  }

  /* 复制文本：优先 Clipboard API，失败时降级为 execCommand */
  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'readonly');
    textarea.style.position = 'fixed';
    textarea.style.top = '-1000px';
    textarea.style.left = '-1000px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    var succeeded = false;
    try {
      succeeded = document.execCommand('copy');
    } catch (err) {
      succeeded = false;
    }
    document.body.removeChild(textarea);
    return succeeded;
  }

  function copyText(text) {
    return new Promise(function (resolve, reject) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () {
          resolve();
        }).catch(function () {
          if (fallbackCopy(text)) {
            resolve();
          } else {
            reject(new Error('copy failed'));
          }
        });
        return;
      }
      if (fallbackCopy(text)) {
        resolve();
      } else {
        reject(new Error('copy failed'));
      }
    });
  }

  /* ---------- 年份 ---------- */
  var yearEl = $('#year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ---------- 主题切换 ---------- */
  (function initTheme() {
    var root = document.documentElement;
    var toggle = $('#themeToggle');
    var STORAGE_KEY = 'reboot-site-theme';

    function applyTheme(theme) {
      root.setAttribute('data-theme', theme);
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', theme === 'light' ? '#f5f8fc' : '#0b1020');
      }
      if (toggle) {
        var isLight = theme === 'light';
        toggle.setAttribute('aria-label', isLight ? '切换到深色主题' : '切换到浅色主题');
        toggle.setAttribute('title', isLight ? '切换到深色主题' : '切换到浅色主题');
      }
    }

    var saved = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      saved = null;
    }
    applyTheme(saved === 'light' ? 'light' : 'dark');

    if (toggle) {
      toggle.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        applyTheme(next);
        try {
          window.localStorage.setItem(STORAGE_KEY, next);
        } catch (err) {
          /* 存储不可用时忽略 */
        }
        showToast(next === 'light' ? '已切换到浅色主题' : '已切换到深色主题');
      });
    }
  })();

  /* ---------- 顶部导航：滚动状态 ---------- */
  (function initHeader() {
    var header = $('#siteHeader');
    if (!header) return;

    function onScroll() {
      if (window.scrollY > 10) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  })();

  /* ---------- 移动端菜单 ---------- */
  (function initMobileMenu() {
    var nav = $('#mainNav');
    var toggle = $('#menuToggle');
    var backdrop = $('#navBackdrop');
    if (!nav || !toggle) return;

    function setMenu(open) {
      nav.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
      if (backdrop) {
        if (open) {
          backdrop.hidden = false;
        } else {
          backdrop.hidden = true;
        }
      }
    }

    closeMobileMenu = function () {
      if (nav.classList.contains('open')) {
        setMenu(false);
      }
    };

    toggle.addEventListener('click', function () {
      setMenu(!nav.classList.contains('open'));
    });

    if (backdrop) {
      backdrop.addEventListener('click', function () {
        setMenu(false);
      });
    }

    $$('a', nav).forEach(function (link) {
      link.addEventListener('click', function () {
        setMenu(false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        setMenu(false);
        toggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1020 && nav.classList.contains('open')) {
        setMenu(false);
      }
    });
  })();

  /* ---------- 导航高亮（滚动监听） ---------- */
  (function initActiveNav() {
    var links = $$('.nav-link');
    if (!links.length) return;

    var map = {};
    var sections = [];
    links.forEach(function (link) {
      var hash = link.getAttribute('href');
      if (!hash || hash.charAt(0) !== '#') return;
      var section = document.getElementById(hash.slice(1));
      if (!section) return;
      map[section.id] = link;
      sections.push(section);
    });

    function setActive(id) {
      links.forEach(function (link) {
        var active = link.getAttribute('href') === '#' + id;
        link.classList.toggle('active', active);
        if (active) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    if (!('IntersectionObserver' in window)) {
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          setActive(entry.target.id);
        }
      });
    }, {
      rootMargin: '-45% 0px -50% 0px',
      threshold: 0
    });

    sections.forEach(function (section) {
      observer.observe(section);
    });
  })();

  /* ---------- 滚动入场动画 ---------- */
  (function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      items.forEach(function (item) {
        item.classList.add('visible');
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '0px 0px -8% 0px',
      threshold: 0.08
    });

    items.forEach(function (item) {
      observer.observe(item);
    });
  })();

  /* ---------- 服务分类筛选 ---------- */
  (function initFilter() {
    var buttons = $$('.filter-btn');
    var cards = $$('.service-card');
    var emptyEl = $('#filterEmpty');
    if (!buttons.length || !cards.length) return;

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        var filter = button.getAttribute('data-filter') || 'all';

        buttons.forEach(function (btn) {
          var active = btn === button;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        var visibleCount = 0;
        cards.forEach(function (card) {
          var category = card.getAttribute('data-category');
          var show = filter === 'all' || category === filter;
          card.classList.toggle('is-hidden', !show);
          if (show) {
            visibleCount += 1;
            card.classList.add('visible');
          }
        });

        if (emptyEl) {
          emptyEl.hidden = visibleCount > 0;
        }
      });
    });

    buttons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.classList.contains('active') ? 'true' : 'false');
    });
  })();

  /* ---------- FAQ 手风琴 ---------- */
  (function initFaq() {
    var items = $$('.faq-item');
    if (!items.length) return;

    items.forEach(function (item) {
      var button = $('.faq-question', item);
      if (!button) return;

      button.addEventListener('click', function () {
        var isOpen = item.classList.contains('open');

        items.forEach(function (other) {
          other.classList.remove('open');
          var otherButton = $('.faq-question', other);
          if (otherButton) {
            otherButton.setAttribute('aria-expanded', 'false');
          }
        });

        if (!isOpen) {
          item.classList.add('open');
          button.setAttribute('aria-expanded', 'true');
        }
      });
    });
  })();

  /* ---------- 一键复制微信号 ---------- */
  function closeFloatingPanel() {
    var panel = $('#floatingPanel');
    var floatingBtn = $('#floatingBtn');
    if (panel) panel.hidden = true;
    if (floatingBtn) floatingBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('panel-open');
  }

  $$('[data-copy-wechat]').forEach(function (button) {
    button.addEventListener('click', function () {
      var menuWasOpen = document.body.classList.contains('menu-open');
      closeMobileMenu();
      if (menuWasOpen) {
        var menuToggle = $('#menuToggle');
        if (menuToggle) menuToggle.focus();
      }
      copyText(WECHAT_ID).then(function () {
        showToast('微信号 ' + WECHAT_ID + ' 已复制，打开微信添加好友即可', 'success');
        closeFloatingPanel();
      }).catch(function () {
        showToast('复制失败，请手动搜索微信号：' + WECHAT_ID, 'error');
      });
    });
  });

  /* ---------- 需求快捷生成器 ---------- */
  (function initNeedGenerator() {
    var form = $('#needForm');
    if (!form) return;

    var checkboxes = $$('input[name="service"]', form);
    var briefInput = $('#needBrief');
    var careerTarget = $('#careerTarget');
    var careerStage = $('#careerStage');
    var careerGoal = $('#careerGoal');
    var errorEl = $('#genError');
    var resultEl = $('#genResult');
    var previewEl = $('#genPreview');
    var copyBtn = $('#copyNeedBtn');
    var resetBtn = $('#resetNeedBtn');
    var currentText = '';

    var CAREER_SERVICES = ['学生简历评估', '职业生涯建议'];

    function buildText() {
      var services = [];
      checkboxes.forEach(function (box) {
        if (box.checked) services.push(box.value);
      });
      var brief = briefInput ? briefInput.value.trim() : '';
      var career = {
        target: careerTarget ? careerTarget.value.trim() : '',
        stage: careerStage ? careerStage.value.trim() : '',
        goal: careerGoal ? careerGoal.value.trim() : ''
      };
      var hasCareerService = services.some(function (name) {
        return CAREER_SERVICES.indexOf(name) !== -1;
      });
      var careerRelevant = hasCareerService || !!(career.target || career.stage || career.goal);
      return {
        services: services,
        brief: brief,
        career: career,
        careerRelevant: careerRelevant,
        valid: services.length > 0 || brief.length > 0 || careerRelevant
      };
    }

    function composeText(data) {
      var lines = [];
      lines.push('你好，我在企业官网看到你们的技术服务，想咨询：');
      lines.push('');
      lines.push('【意向服务】' + (data.services.length ? data.services.join('、') : '暂未确定，想先沟通'));
      if (data.careerRelevant) {
        lines.push('【目标岗位 / 方向】' + (data.career.target || '待补充'));
        lines.push('【年级 / 届别或工作年限】' + (data.career.stage || '待补充'));
        lines.push('【求职 / 发展方向】' + (data.career.goal || '待补充'));
      }
      if (data.brief) {
        lines.push('【需求说明】' + data.brief);
      } else {
        lines.push('【需求说明】希望先了解方案和报价，具体细节可微信沟通');
      }
      lines.push('【期望时间】待沟通');
      lines.push('咨询微信：' + WECHAT_ID);
      lines.push('');
      lines.push('麻烦帮忙评估一下方案与报价，谢谢！');
      return lines.join('\n');
    }

    function generate(options) {
      var opts = options || {};
      var data = buildText();

      if (!data.valid) {
        if (errorEl) errorEl.hidden = false;
        if (resultEl) resultEl.hidden = true;
        currentText = '';
        return false;
      }

      currentText = composeText(data);
      if (errorEl) errorEl.hidden = true;
      if (previewEl) previewEl.textContent = currentText;
      if (resultEl) resultEl.hidden = false;
      if (!opts.quiet) {
        showToast('咨询文案已生成，可直接复制', 'success');
      }
      return true;
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var ok = generate();
      if (!ok && briefInput) {
        briefInput.focus();
      }
      if (ok && resultEl) {
        resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    /* 已生成后修改选项或描述，静默同步预览 */
    checkboxes.forEach(function (box) {
      box.addEventListener('change', function () {
        if (resultEl && !resultEl.hidden) {
          generate({ quiet: true });
        } else if (errorEl && !errorEl.hidden) {
          var data = buildText();
          if (data.valid) errorEl.hidden = true;
        }
      });
    });

    if (briefInput) {
      briefInput.addEventListener('input', function () {
        if (resultEl && !resultEl.hidden) {
          generate({ quiet: true });
        } else if (errorEl && !errorEl.hidden) {
          var data = buildText();
          if (data.valid) errorEl.hidden = true;
        }
      });
    }

    [careerTarget, careerStage, careerGoal].forEach(function (input) {
      if (!input) return;
      input.addEventListener('input', function () {
        if (resultEl && !resultEl.hidden) {
          generate({ quiet: true });
        } else if (errorEl && !errorEl.hidden) {
          var data = buildText();
          if (data.valid) errorEl.hidden = true;
        }
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (!currentText) {
          showToast('请先生成咨询文案', 'error');
          return;
        }
        var originalLabel = copyBtn.textContent;
        copyText(currentText).then(function () {
          showToast('咨询文案已复制，粘贴到微信发送即可', 'success');
          copyBtn.textContent = '已复制 ✓';
          window.setTimeout(function () {
            copyBtn.textContent = originalLabel;
          }, 1800);
        }).catch(function () {
          showToast('复制失败，请长按或手动选择上方文案复制', 'error');
        });
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        currentText = '';
        if (errorEl) errorEl.hidden = true;
        if (resultEl) resultEl.hidden = true;
        if (previewEl) previewEl.textContent = '';
        if (copyBtn) copyBtn.textContent = '复制完整文案';
        showToast('已清空，可重新选择服务');
        if (briefInput) briefInput.focus();
      });
    }

    /* 服务卡片「咨询此项服务」：联动生成器 */
    $$('[data-consult]').forEach(function (button) {
      button.addEventListener('click', function () {
        var serviceName = button.getAttribute('data-consult');
        var targetBox = null;

        checkboxes.forEach(function (box) {
          if (box.value === serviceName) {
            box.checked = true;
            targetBox = box;
          }
        });

        if (targetBox) {
          targetBox.dispatchEvent(new Event('change', { bubbles: true }));
        }

        /* 首次点击即静默生成结构化咨询文案，避免与提示重复弹双 Toast */
        generate({ quiet: true });

        var generator = $('.generator-card');
        if (generator) {
          generator.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        var isCareer = CAREER_SERVICES.indexOf(serviceName) !== -1;
        var focusTarget = isCareer && careerTarget ? careerTarget : briefInput;
        window.setTimeout(function () {
          if (focusTarget) focusTarget.focus({ preventScroll: true });
        }, 420);

        showToast(isCareer
          ? '已勾选「' + serviceName + '」并生成咨询模板，补充目标岗位/年级/求职方向即可'
          : '已勾选「' + serviceName + '」并生成咨询文案，可继续补充需求', 'success');
      });
    });
  })();

  /* ---------- 悬浮微信组件 ---------- */
  (function initFloatingWechat() {
    var btn = $('#floatingBtn');
    var panel = $('#floatingPanel');
    var closeBtn = $('#closeFloatingPanel');
    if (!btn || !panel) return;

    function setOpen(open) {
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? '收起微信咨询面板' : '打开微信咨询');
      document.body.classList.toggle('panel-open', open);
    }

    btn.addEventListener('click', function () {
      setOpen(panel.hidden);
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        setOpen(false);
        btn.focus();
      });
    }

    document.addEventListener('click', function (event) {
      if (panel.hidden) return;
      var container = $('#floatingWechat');
      if (container && !container.contains(event.target)) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !panel.hidden) {
        setOpen(false);
        btn.focus();
      }
    });
  })();

  /* 暴露少量只读信息，便于自动化检查（不影响正常使用） */
  window.__REBOOT_SITE__ = {
    wechat: WECHAT_ID,
    version: '1.1.0'
  };
})();
