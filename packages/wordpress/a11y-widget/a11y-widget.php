<?php
/**
 * Plugin Name:       Accessibility Widget (A11yW)
 * Plugin URI:        https://github.com/your-org/a11y-widget
 * Description:       Lets visitors adjust text size, contrast, spacing, fonts, motion and reading aids. A user-preference layer for an accessible site, not a compliance fix.
 * Version:           0.1.0
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * License:           MIT
 * Text Domain:       a11y-widget
 * Domain Path:       /languages
 *
 * Works on NIC S3WaaS district sites and any self-hosted WordPress. Files are served from this
 * plugin's own folder: no CDN, no third-party requests, no inline scripts (CSP friendly).
 */

defined( 'ABSPATH' ) || exit;

define( 'A11YW_VERSION', '0.1.0' );
define( 'A11YW_URL', plugin_dir_url( __FILE__ ) );
define( 'A11YW_DIR', plugin_dir_path( __FILE__ ) );

require_once A11YW_DIR . 'includes/class-a11yw-settings.php';

A11yW_Settings::init();

add_action( 'init', static function () {
	load_plugin_textdomain( 'a11y-widget', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );
} );

/**
 * SRI hashes written by the build (assets/js/integrity.json). If missing, tags are printed
 * without integrity rather than breaking the site.
 */
function a11yw_integrity( $file ) {
	static $map = null;
	if ( null === $map ) {
		$path = A11YW_DIR . 'assets/js/integrity.json';
		$map  = array();
		if ( is_readable( $path ) ) {
			$json = json_decode( (string) file_get_contents( $path ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
			if ( is_array( $json ) && isset( $json['files'] ) && is_array( $json['files'] ) ) {
				$map = $json['files'];
			}
		}
	}
	return isset( $map[ $file ] ) ? (string) $map[ $file ] : '';
}

function a11yw_enabled_here() {
	return ! is_admin() && ! wp_doing_ajax() && ! ( defined( 'REST_REQUEST' ) && REST_REQUEST );
}

/** Head loader: re-applies saved settings before first paint. Priority 99 = after theme CSS. */
add_action( 'wp_head', static function () {
	if ( ! a11yw_enabled_here() ) {
		return;
	}
	$attrs = array(
		'src'            => A11YW_URL . 'assets/js/a11yw-loader.js?ver=' . A11YW_VERSION,
		'data-font-base' => A11YW_URL . 'assets/js/fonts/',
	);
	$integrity = a11yw_integrity( 'a11yw-loader.js' );
	if ( $integrity ) {
		$attrs['integrity']   = $integrity;
		$attrs['crossorigin'] = 'anonymous';
	}
	wp_print_script_tag( $attrs );
}, 99 );

/** The widget itself, deferred, configured through data attributes (no inline JS). */
add_action( 'wp_footer', static function () {
	if ( ! a11yw_enabled_here() ) {
		return;
	}
	$o     = A11yW_Settings::get();
	$attrs = array(
		'src'                => A11YW_URL . 'assets/js/a11yw.js?ver=' . A11YW_VERSION,
		'defer'              => true,
		'data-preset'        => $o['preset'],
		'data-languages'     => implode( ',', $o['languages'] ),
		'data-side'          => $o['side'],
		'data-bottom'        => (string) $o['bottom'],
		'data-side-offset'   => (string) $o['side_offset'],
		'data-font-base'     => A11YW_URL . 'assets/js/fonts/',
	);
	if ( $o['statement_url'] ) {
		$attrs['data-statement-url'] = $o['statement_url'];
	}
	if ( $o['report_url'] ) {
		$attrs['data-report-url'] = $o['report_url'];
	}
	if ( ! $o['shortcut'] ) {
		$attrs['data-shortcut'] = 'false';
	}
	if ( $o['accent'] ) {
		$attrs['data-accent'] = $o['accent'];
	}
	if ( $o['tts_endpoint'] ) {
		$attrs['data-tts-endpoint'] = $o['tts_endpoint'];
	}
	if ( $o['exclude'] ) {
		$attrs['data-exclude'] = $o['exclude'];
	}
	if ( $o['disabled'] ) {
		$attrs['data-disable'] = implode( ',', $o['disabled'] );
	}
	$integrity = a11yw_integrity( 'a11yw.js' );
	if ( $integrity ) {
		$attrs['integrity']   = $integrity;
		$attrs['crossorigin'] = 'anonymous';
	}
	// wp_print_script_tag escapes every attribute value.
	wp_print_script_tag( $attrs );
} );

add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), static function ( $links ) {
	$url = admin_url( 'options-general.php?page=a11y-widget' );
	array_unshift( $links, '<a href="' . esc_url( $url ) . '">' . esc_html__( 'Settings', 'a11y-widget' ) . '</a>' );
	return $links;
} );
