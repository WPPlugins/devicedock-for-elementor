/* DeviceDock for Elementor — logic with no DOM, shared by the editor script and the tests. */
(function (root, factory) {
	if (typeof module === 'object' && module.exports) {
		module.exports = factory();
	} else {
		root.RFloatCore = factory();
	}
})(typeof self !== 'undefined' ? self : this, function () {
	'use strict';

	var MIN_WIDTH = 240;
	var MAX_WIDTH = 2560;

	var DEFAULT_BREAKPOINTS = {
		mobile: { value: 767, direction: 'max', is_enabled: true },
		tablet: { value: 1024, direction: 'max', is_enabled: true }
	};

	// Portrait CSS viewport widths.
	var PRESETS = {
		iPhone: [
			['iPhone 13 mini', 375], ['iPhone 13 / 13 Pro', 390], ['iPhone 13 Pro Max', 428],
			['iPhone 14', 390], ['iPhone 14 Plus', 428], ['iPhone 14 Pro', 393], ['iPhone 14 Pro Max', 430],
			['iPhone 15 / 15 Pro', 393], ['iPhone 15 Plus / Pro Max', 430],
			['iPhone 16e', 390], ['iPhone 16', 393], ['iPhone 16 Plus', 430], ['iPhone 16 Pro', 402], ['iPhone 16 Pro Max', 440],
			['iPhone 17e', 390], ['iPhone 17 / 17 Pro', 402], ['iPhone Air', 420], ['iPhone 17 Pro Max', 440],
			['iPhone 18 Pro', 402], ['iPhone 18 Pro Max', 440],
			['iPhone Duo (folded)', 382], ['iPhone Duo (unfolded)', 669]
		],
		iPad: [
			['iPad mini', 744], ['iPad 10.2"', 810], ['iPad (A16)', 820], ['iPad Air 11"', 820],
			['iPad Pro 11"', 834], ['iPad Air 13"', 1024], ['iPad Pro 12.9"', 1024], ['iPad Pro 13"', 1032]
		]
	};

	function enabled(breakpoints) {
		var source = breakpoints && Object.keys(breakpoints).length ? breakpoints : DEFAULT_BREAKPOINTS;
		return Object.keys(source)
			.filter(function (key) { return source[key].is_enabled !== false; })
			.map(function (key) {
				return { key: key, value: Number(source[key].value), direction: source[key].direction || 'max' };
			})
			.sort(function (a, b) { return a.value - b.value; });
	}

	function deviceList(breakpoints) {
		var list = enabled(breakpoints);
		var wide = list.filter(function (b) { return b.direction === 'min'; });
		var narrow = list.filter(function (b) { return b.direction === 'max'; }).reverse();
		return wide.map(key).concat('desktop', narrow.map(key));
	}

	function key(b) {
		return b.key;
	}

	function deviceForWidth(width, breakpoints) {
		var list = enabled(breakpoints);
		var i;
		for (i = 0; i < list.length; i++) {
			if (list[i].direction === 'max' && width <= list[i].value) {
				return list[i].key;
			}
		}
		for (i = list.length - 1; i >= 0; i--) {
			if (list[i].direction === 'min' && width >= list[i].value) {
				return list[i].key;
			}
		}
		return 'desktop';
	}

	function parseWidth(text) {
		var n = parseFloat(text);
		if (!isFinite(n)) {
			return null;
		}
		return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(n)));
	}

	function scaleFor(width, room) {
		return room > 0 && width > room ? room / width : 1;
	}

	function hideControl(container, device) {
		var controls = container && container.settings && container.settings.controls;
		return (controls && controls['hide_' + device]) || null;
	}

	function supports(container, device) {
		return !!hideControl(container, device);
	}

	function isHidden(container, device) {
		return supports(container, device) && !!container.settings.get('hide_' + device);
	}

	function toggleSettings(container, device) {
		var control = hideControl(container, device);
		if (!control) {
			return null;
		}
		var settings = {};
		settings['hide_' + device] = isHidden(container, device) ? '' : (control.return_value || 'hidden-' + device);
		return settings;
	}

	function selectedContainer(editor) {
		var selection = editor && editor.selection;
		var elements = selection && selection.getElements ? selection.getElements() : [];
		return elements.length ? elements[elements.length - 1] : null;
	}

	function titleOf(container, editor) {
		var custom = container.settings.get('_title');
		if (custom) {
			return custom;
		}
		var widgetType = container.model.get('widgetType');
		var cached = widgetType && editor.widgetsCache && editor.widgetsCache[widgetType];
		if (cached && cached.title) {
			return cached.title;
		}
		var name = widgetType || container.model.get('elType') || 'Element';
		return name.charAt(0).toUpperCase() + name.slice(1);
	}

	// Matched on the physical key: with Option held, a Mac types "®" instead of "r".
	function isToggleKey(event) {
		return event.code === 'KeyR' && !!event.altKey &&
			!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.repeat;
	}

	var ICON_PATHS = {
		eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
		eyeOff: '<path d="M3 10c2 3 5.2 4.8 9 4.8s7-1.8 9-4.8M12 14.8V18M6.5 13.4 4.6 16M17.5 13.4l1.9 2.6"/>',
		devices: '<path d="M10 17H3.5A1.5 1.5 0 0 1 2 15.5v-9A1.5 1.5 0 0 1 3.5 5h13A1.5 1.5 0 0 1 18 6.5V8M6 20h4"/><rect x="14" y="11" width="8" height="10" rx="1.5"/>',
		minus: '<path d="M5 12h14"/>',
		sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
		widescreen: '<rect x="1.5" y="6" width="21" height="11" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
		desktop: '<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
		laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2 19h20"/>',
		tabletWide: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M18 11v2"/>',
		tablet: '<rect x="3.5" y="2.5" width="17" height="19" rx="2"/><path d="M11 18h2"/>',
		mobileWide: '<rect x="2.5" y="7" width="19" height="10" rx="2"/><path d="M18 11v2"/>',
		mobile: '<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M11 17h2"/>'
	};

	var DEVICE_ICONS = { tablet_extra: 'tabletWide', mobile_extra: 'mobileWide' };

	function deviceIcon(device) {
		return DEVICE_ICONS[device] || device;
	}

	function icon(name) {
		return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" ' +
			'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICON_PATHS[name] + '</svg>';
	}

	var SLOTS = ['desktop', 'tablet', 'mobile'];
	// null means "full width of the editor".
	var SLOT_DEFAULTS = { desktop: null, tablet: 820, mobile: 390 };
	var DESKTOP_PRESETS = [
		['Laptop 1280', 1280], ['Laptop 1366', 1366], ['Desktop 1440', 1440],
		['Desktop 1536', 1536], ['Full HD 1920', 1920]
	];

	function normalizeSlots(saved) {
		var slots = {};
		SLOTS.forEach(function (slot) {
			var width = parseWidth(saved && saved[slot]);
			slots[slot] = width === null ? SLOT_DEFAULTS[slot] : width;
		});
		return slots;
	}

	function presetsFor(slot) {
		return { desktop: DESKTOP_PRESETS, tablet: PRESETS.iPad, mobile: PRESETS.iPhone }[slot];
	}

	// Several models share a width, so the remembered name decides between them. -1 when none fits.
	function presetIndex(slot, width, model) {
		var first = -1;
		var chosen = -1;
		presetsFor(slot).forEach(function (preset, i) {
			if (preset[1] !== width) {
				return;
			}
			if (first < 0) {
				first = i;
			}
			if (preset[0] === model) {
				chosen = i;
			}
		});
		return chosen < 0 ? first : chosen;
	}

	function family(device) {
		var name = device.split('_')[0];
		return name === 'mobile' || name === 'tablet' ? name : 'desktop';
	}

	// The breakpoint a slot's width really falls in, when that is not the slot's own kind.
	function mismatch(slot, width, breakpoints) {
		if (width === null) {
			return null;
		}
		var actual = family(deviceForWidth(width, breakpoints));
		return actual === slot ? null : actual;
	}

	return {
		SLOTS: SLOTS,
		normalizeSlots: normalizeSlots,
		presetsFor: presetsFor,
		presetIndex: presetIndex,
		mismatch: mismatch,
		isToggleKey: isToggleKey,
		icon: icon,
		deviceIcon: deviceIcon,
		PRESETS: PRESETS,
		deviceList: deviceList,
		deviceForWidth: deviceForWidth,
		parseWidth: parseWidth,
		scaleFor: scaleFor,
		supports: supports,
		isHidden: isHidden,
		toggleSettings: toggleSettings,
		selectedContainer: selectedContainer,
		titleOf: titleOf
	};
});
