/* DeviceDock for Elementor — floating popup inside the Elementor editor. */
(function () {
	'use strict';

	var core = window.RFloatCore;
	var PANEL_KEY = 'rfloat-position';
	var BUTTON_KEY = 'rfloat-button-position';
	var COLLAPSED_KEY = 'rfloat-collapsed';
	var WIDTHS_KEY = 'rfloat-widths';
	var MODELS_KEY = 'rfloat-models';
	var SHORTCUT_HINT = /Mac/.test(navigator.platform) ? 'Option+R' : 'Alt+R';
	var LABELS = {
		widescreen: 'Widescreen', desktop: 'Desktop', laptop: 'Laptop',
		tablet_extra: 'Tablet Extra', tablet: 'Tablet',
		mobile_extra: 'Mobile Extra', mobile: 'Mobile'
	};
	var STYLE_PROPS = ['width', 'min-width', 'max-width', 'height', 'max-height', 'flex', 'transform', 'transform-origin', 'margin-left', 'margin-right', 'transition'];

	var ui = {};
	var lastOpened = null;
	var width = null;
	var widthDevice = null;
	var collapsed = false;
	var slots = null;
	var models = null;

	function ready() {
		return window.elementor && window.$e && window.elementor.config &&
			window.elementor.channels && window.elementor.channels.deviceMode &&
			document.getElementById('elementor-preview-responsive-wrapper');
	}

	function breakpoints() {
		var responsive = window.elementor.config.responsive || {};
		return responsive.activeBreakpoints || responsive.breakpoints;
	}

	function currentMode() {
		return window.elementor.channels.deviceMode.request('currentMode') || 'desktop';
	}

	function changeMode(device) {
		if (currentMode() !== device) {
			window.elementor.changeDeviceMode(device);
		}
	}

	function selected() {
		var container = core.selectedContainer(window.elementor);
		if (!container && lastOpened && window.elementor.getContainer(lastOpened.id)) {
			container = lastOpened;
		}
		return container && container.type !== 'document' ? container : null;
	}

	function trackPanel() {
		var hooks = window.elementor.hooks;
		if (!hooks) {
			return;
		}
		['widget', 'container', 'section', 'column'].forEach(function (type) {
			hooks.addAction('panel/open_editor/' + type, function (panel, model, view) {
				lastOpened = view && view.getContainer ? view.getContainer() : null;
			});
		});
	}

	function el(tag, className, text) {
		var node = document.createElement(tag);
		node.className = className;
		if (text) {
			node.textContent = text;
		}
		return node;
	}

	function build() {
		ui.root = el('div', 'rfloat');
		ui.root.setAttribute('role', 'dialog');
		ui.root.setAttribute('aria-label', 'Responsive controls');

		ui.head = el('div', 'rfloat-head');
		ui.title = el('span', 'rfloat-title');
		ui.head.appendChild(ui.title);
		ui.collapse = iconButton('rfloat-collapse', 'minus', 'Collapse (' + SHORTCUT_HINT + ')');
		ui.collapse.addEventListener('click', function () { setCollapsed(true); });
		ui.head.appendChild(ui.collapse);
		ui.head.appendChild(el('span', 'rfloat-grip', '⠿'));

		var body = el('div', 'rfloat-body');
		var devices = el('div', 'rfloat-devices');
		ui.buttons = core.deviceList(breakpoints()).map(function (device) {
			var button = el('button', 'rfloat-device');
			button.type = 'button';
			button.dataset.device = device;
			button.appendChild(el('span', 'rfloat-device-name', LABELS[device] || device));
			var state = el('span', 'rfloat-device-state');
			state.appendChild(el('span', 'rfloat-device-icon'));
			button.appendChild(state);
			button.addEventListener('click', function () { toggle(device); });
			devices.appendChild(button);
			return button;
		});

		ui.note = el('div', 'rfloat-note');
		slots = core.normalizeSlots(read(WIDTHS_KEY));
		models = Object.assign({}, read(MODELS_KEY));

		var previewHead = el('div', 'rfloat-section');
		previewHead.appendChild(el('span', '', 'Preview'));
		var gear = iconButton('rfloat-gear', 'sliders', 'Set preview widths');
		gear.setAttribute('aria-expanded', 'false');
		gear.addEventListener('click', function () {
			var open = ui.settings.style.display === 'none';
			ui.settings.style.display = open ? '' : 'none';
			gear.setAttribute('aria-expanded', String(open));
			keepOnScreen(ui.root);
		});
		previewHead.appendChild(gear);

		var previews = buildPreviews();
		ui.settings = buildSettings();
		ui.settings.style.display = 'none';

		[el('div', 'rfloat-section', 'Show / Hide'), devices, previewHead, previews, ui.settings, ui.note]
			.forEach(function (node) { body.appendChild(node); });
		ui.root.appendChild(ui.head);
		ui.root.appendChild(body);

		// Keys typed in the popup must not trigger editor shortcuts (e.g. Delete removes the element).
		// The popup's own shortcut is caught earlier, in the capture phase.
		ui.root.addEventListener('keydown', function (event) { event.stopPropagation(); });

		ui.fab = iconButton('rfloat-fab', 'devices', 'Open responsive controls (' + SHORTCUT_HINT + ')');
		ui.badge = el('span', 'rfloat-badge');
		ui.fab.appendChild(ui.badge);

		document.body.appendChild(ui.root);
		document.body.appendChild(ui.fab);

		makeDraggable(ui.head, ui.root, PANEL_KEY);
		var wasDragged = makeDraggable(ui.fab, ui.fab, BUTTON_KEY);
		ui.fab.addEventListener('click', function () {
			if (!wasDragged()) {
				setCollapsed(false);
			}
		});
		document.addEventListener('keydown', onShortcut, true);
		window.addEventListener('resize', onResize);
		setCollapsed(read(COLLAPSED_KEY) === 1);
	}

	function buildPreviews() {
		var group = el('div', 'rfloat-devices');
		ui.previews = {};
		core.SLOTS.forEach(function (slot) {
			var button = el('button', 'rfloat-preview');
			button.type = 'button';
			button.dataset.preview = slot;
			var name = el('span', 'rfloat-device-name');
			name.innerHTML = core.icon(slot);
			button.appendChild(name);
			button.appendChild(el('span', 'rfloat-preview-width'));
			button.addEventListener('click', function () { setWidth(slots[slot]); });
			ui.previews[slot] = button;
			group.appendChild(button);
		});
		return group;
	}

	function buildSettings() {
		var panel = el('div', 'rfloat-settings');
		ui.slotFields = {};
		core.SLOTS.forEach(function (slot) {
			var row = el('div', 'rfloat-slot');
			var name = el('span', 'rfloat-slot-name');
			name.innerHTML = core.icon(slot);
			name.title = LABELS[slot];

			var select = el('select', 'rfloat-select');
			select.dataset.slotSelect = slot;
			select.setAttribute('aria-label', LABELS[slot] + ' preview model');
			select.add(new Option(slot === 'desktop' ? 'Full width' : 'Custom', ''));
			core.presetsFor(slot).forEach(function (preset) {
				select.add(new Option(preset[0] + ' \u2014 ' + preset[1] + 'px', preset[1]));
			});

			var input = el('input', 'rfloat-input');
			input.type = 'number';
			input.min = 240;
			input.max = 2560;
			input.dataset.slotInput = slot;
			input.placeholder = slot === 'desktop' ? 'Full' : 'px';
			input.setAttribute('aria-label', LABELS[slot] + ' preview width');

			var warning = el('div', 'rfloat-warning');

			select.addEventListener('change', function () {
				// "Custom" keeps the current number so it can be edited by hand.
				if (select.value !== '' || slot === 'desktop') {
					var preset = core.presetsFor(slot)[select.selectedIndex - 1];
					setSlot(slot, select.value, preset && preset[0]);
				}
			});
			input.addEventListener('change', function () { setSlot(slot, input.value); });

			[name, select, input, warning].forEach(function (node) { row.appendChild(node); });
			ui.slotFields[slot] = { select: select, input: input, warning: warning };
			panel.appendChild(row);
			showSlot(slot);
		});
		return panel;
	}

	function setSlot(slot, value, model) {
		var changed = {};
		Object.keys(slots).forEach(function (key) { changed[key] = slots[key]; });
		changed[slot] = value;
		slots = core.normalizeSlots(changed);
		store(WIDTHS_KEY, slots);
		models[slot] = model;
		store(MODELS_KEY, models);
		showSlot(slot);
		// Picking a device shows it straight away.
		setWidth(slots[slot]);
	}

	function showSlot(slot) {
		var field = ui.slotFields[slot];
		var value = slots[slot];
		var text = value === null ? 'Full' : String(value);
		field.input.value = value === null ? '' : value;
		// The first option is "Full width" or "Custom"; the presets follow in order.
		field.select.selectedIndex = core.presetIndex(slot, value, models[slot]) + 1;
		var actual = core.mismatch(slot, value, breakpoints());
		field.warning.textContent = actual ? 'On this site, ' + value + 'px counts as ' + LABELS[actual] + '.' : '';
		var button = ui.previews[slot];
		button.lastChild.textContent = text;
		button.title = 'Preview ' + LABELS[slot] + ': ' + (value === null ? 'full width' : value + 'px');
		button.setAttribute('aria-label', button.title);
	}

	function iconButton(className, iconName, label) {
		var button = el('button', className);
		button.type = 'button';
		button.title = label;
		button.setAttribute('aria-label', label);
		button.innerHTML = core.icon(iconName);
		return button;
	}

	function setCollapsed(value) {
		collapsed = value;
		ui.root.style.display = value ? 'none' : '';
		ui.fab.style.display = value ? '' : 'none';
		store(COLLAPSED_KEY, value ? 1 : 0);
		keepOnScreen(value ? ui.fab : ui.root);
	}

	function onShortcut(event) {
		if (core.isToggleKey(event)) {
			event.preventDefault();
			event.stopPropagation();
			setCollapsed(!collapsed);
		}
	}

	// The preview iframe has its own document, replaced whenever the preview reloads.
	function watchPreviewKeys() {
		var preview = window.elementor.$previewContents && window.elementor.$previewContents[0];
		if (preview && preview !== ui.previewDocument) {
			ui.previewDocument = preview;
			preview.addEventListener('keydown', onShortcut, true);
		}
	}

	function toggle(device) {
		var container = selected();
		var settings = container && core.toggleSettings(container, device);
		if (!settings) {
			return;
		}
		window.$e.run('document/elements/settings', {
			container: container,
			settings: settings,
			options: { external: true }
		});
		render();
	}

	function setWidth(value) {
		width = value;
		if (value === null) {
			widthDevice = null;
			clearPreview();
			changeMode('desktop');
		} else {
			widthDevice = core.deviceForWidth(value, breakpoints());
			changeMode(widthDevice);
			applyPreview();
		}
		render();
	}

	function wrapper() {
		return document.getElementById('elementor-preview-responsive-wrapper');
	}

	function clearPreview() {
		STYLE_PROPS.forEach(function (prop) { wrapper().style.removeProperty(prop); });
	}

	function applyPreview() {
		var node = wrapper();
		var room = node.parentElement.clientWidth;
		var scale = core.scaleFor(width, room);
		function set(prop, value) {
			node.style.setProperty(prop, value, 'important');
		}
		set('transition', 'width .3s ease');
		set('width', width + 'px');
		set('min-width', width + 'px');
		set('max-width', width + 'px');
		set('flex', 'none');
		if (scale < 1) {
			var margin = (room - width) / 2 + 'px';
			set('height', 100 / scale + '%');
			set('max-height', 'none');
			set('transform', 'scale(' + scale + ')');
			set('transform-origin', 'top center');
			set('margin-left', margin);
			set('margin-right', margin);
		} else {
			['height', 'max-height', 'transform', 'transform-origin', 'margin-left', 'margin-right'].forEach(function (prop) {
				node.style.removeProperty(prop);
			});
		}
	}

	function render() {
		watchPreviewKeys();
		var mode = currentMode();

		// The user switched device with Elementor's own bar: hand the preview back.
		if (width !== null && mode !== widthDevice) {
			width = widthDevice = null;
			clearPreview();
		}

		var container = selected();
		var title = container ? core.titleOf(container, window.elementor) : 'No element selected';
		if (ui.title.textContent !== title) {
			ui.title.textContent = title;
		}

		var unsupported = false;
		ui.buttons.forEach(function (button) {
			var device = button.dataset.device;
			var usable = !!container && core.supports(container, device);
			var hidden = usable && core.isHidden(container, device);
			unsupported = unsupported || (!!container && !usable);
			button.disabled = !usable;
			button.classList.toggle('is-hidden', hidden);
			button.setAttribute('aria-pressed', String(hidden));
			var state = hidden ? 'Hidden' : 'Shown';
			var eye = usable ? (hidden ? 'eyeOff' : 'eye') : '';
			if (button.dataset.eye !== eye) {
				button.dataset.eye = eye;
				button.lastChild.firstChild.innerHTML = eye ? core.icon(eye) : '';
			}
			// The state is drawn as an eye; tooltip and screen readers get it in words.
			var label = (LABELS[device] || device) + (usable ? ': ' + state : '');
			if (button.title !== label) {
				button.title = label;
				button.setAttribute('aria-label', label);
			}
		});

		var badge = width === null ? '' : String(width);
		if (ui.badge.textContent !== badge) {
			ui.badge.textContent = badge;
		}

		var note = !container ? 'Click a widget to show or hide it.' :
			unsupported ? 'This element type has no Show/Hide switch.' : '';
		if (ui.note.textContent !== note) {
			ui.note.textContent = note;
		}
	}

	function place(node, left, top) {
		var maxLeft = Math.max(0, window.innerWidth - node.offsetWidth);
		var maxTop = Math.max(0, window.innerHeight - node.offsetHeight);
		node.style.left = Math.min(maxLeft, Math.max(0, left)) + 'px';
		node.style.top = Math.min(maxTop, Math.max(0, top)) + 'px';
		node.style.right = 'auto';
	}

	// Only a moved (or visible, measurable) element needs pulling back inside the window.
	function keepOnScreen(node) {
		if (node.style.left && node.offsetWidth) {
			place(node, parseFloat(node.style.left), parseFloat(node.style.top));
		}
	}

	function onResize() {
		keepOnScreen(ui.root);
		keepOnScreen(ui.fab);
		if (width !== null) {
			applyPreview();
		}
	}

	function read(key) {
		try {
			return JSON.parse(window.localStorage.getItem(key));
		} catch (e) {
			return null;
		}
	}

	function store(key, value) {
		try {
			window.localStorage.setItem(key, JSON.stringify(value));
		} catch (e) {
			// Storage can be blocked; the popup then starts open at its default spot.
		}
	}

	// Returns a function telling whether the last press turned into a drag, so a drag is not also a click.
	function makeDraggable(handle, node, key) {
		var start = null;
		var dragged = false;
		var saved = read(key);
		if (saved) {
			node.style.left = saved.left + 'px';
			node.style.top = saved.top + 'px';
			node.style.right = 'auto';
		}
		handle.addEventListener('pointerdown', function (event) {
			var inner = event.target.closest('button');
			if (event.button !== 0 || (inner && inner !== handle)) {
				return;
			}
			var rect = node.getBoundingClientRect();
			start = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
			dragged = false;
			// Capture keeps the drag alive while the pointer is over the preview iframe.
			handle.setPointerCapture(event.pointerId);
			event.preventDefault();
		});
		handle.addEventListener('pointermove', function (event) {
			if (!start) {
				return;
			}
			var dx = event.clientX - start.x;
			var dy = event.clientY - start.y;
			// A few pixels of jitter still count as a click.
			if (dragged || Math.abs(dx) + Math.abs(dy) > 4) {
				dragged = true;
				place(node, start.left + dx, start.top + dy);
			}
		});
		['pointerup', 'pointercancel'].forEach(function (type) {
			handle.addEventListener(type, function () {
				if (start && dragged) {
					var rect = node.getBoundingClientRect();
					store(key, { left: rect.left, top: rect.top });
				}
				start = null;
			});
		});
		return function () {
			var result = dragged;
			dragged = false;
			return result;
		};
	}

	var waiting = window.setInterval(function () {
		if (!ready()) {
			return;
		}
		window.clearInterval(waiting);
		trackPanel();
		build();
		render();
		window.setInterval(render, 250);
	}, 300);
})();
