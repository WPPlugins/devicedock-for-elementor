<?php
/**
 * Plugin Name:       DeviceDock for Elementor
 * Description:       A floating popup in the Elementor editor: show/hide the selected element per device and preview any screen width.
 * Version:           1.0.1
 * Author:            4dot.agency
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Requires Plugins:  elementor
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       devicedock-for-elementor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const DEVICEDOCK_VERSION = '1.0.1';

add_action(
	'elementor/editor/after_enqueue_scripts',
	function () {
		$base = plugin_dir_url( __FILE__ ) . 'assets/';
		wp_enqueue_script( 'devicedock-core', $base . 'core.js', array(), DEVICEDOCK_VERSION, true );
		wp_enqueue_script( 'devicedock-editor', $base . 'editor.js', array( 'devicedock-core' ), DEVICEDOCK_VERSION, true );
	}
);

add_action(
	'elementor/editor/after_enqueue_styles',
	function () {
		wp_enqueue_style( 'devicedock', plugin_dir_url( __FILE__ ) . 'assets/editor.css', array(), DEVICEDOCK_VERSION );
	}
);

add_action(
	'admin_notices',
	function () {
		if ( did_action( 'elementor/loaded' ) || ! current_user_can( 'activate_plugins' ) ) {
			return;
		}
		echo '<div class="notice notice-warning"><p>' .
			esc_html__( 'DeviceDock needs the Elementor plugin to be installed and active.', 'devicedock-for-elementor' ) .
			'</p></div>';
	}
);
