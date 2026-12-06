=== DeviceDock for Elementor ===
Contributors: marzh
Tags: elementor, responsive, mobile, preview, breakpoints
Requires at least: 6.0
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.0.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Show, hide and preview any screen size from one floating panel inside the Elementor editor.

== Description ==

Adjusting a layout for different screens usually means many clicks: select a widget, open the Advanced tab, open the Responsive section, flip a switch, then change the preview device. DeviceDock puts those actions in a small panel that floats over the Elementor editor.

DeviceDock is free. Every feature is included.

= Features =

* **Show / Hide per device.** Select an element and click Desktop, Tablet or Mobile. The panel shows the name of the selected element and an eye icon for each state.
* **Uses Elementor's own settings.** DeviceDock changes the same "Hide On" settings found under Advanced > Responsive. Your choices remain if you deactivate the plugin.
* **One-click preview.** Three buttons switch the preview between your Desktop, Tablet and Mobile widths.
* **Choose your own widths.** Pick an iPhone (13 to 18, iPhone Air, iPhone Duo), an iPad, a common laptop or desktop size, or type any width from 240 to 2560 pixels. The preview updates as soon as you choose.
* **Breakpoint warnings.** If a width falls into a different breakpoint group on your site, for example a small tablet that counts as Mobile, the panel tells you.
* **Follows your site's breakpoints.** Additional breakpoints enabled in Elementor get their own Show / Hide buttons.
* **Out of the way when you need it.** Drag the panel anywhere, or collapse it into a small round button with Alt+R (Option+R on Mac).

The panel appears only inside the Elementor editor. Visitors to your site never see it.

= Requirements =

The free Elementor plugin must be installed and active.

= Privacy =

DeviceDock makes no requests to external services and collects no data. The panel position, its open or collapsed state and your preview widths and chosen device models are saved in your own browser (local storage).

DeviceDock is an independent project. It is not affiliated with or endorsed by Elementor. Device names are trademarks of their respective owners and are used only to describe screen sizes.

== Installation ==

1. In your WordPress admin, go to Plugins > Add New.
2. Search for "DeviceDock for Elementor", or choose Upload Plugin and select the zip file.
3. Click Install Now, then Activate.
4. Open any page with Edit with Elementor. The panel appears near the top right.

== Frequently Asked Questions ==

= Do I need Elementor Pro? =

No. The free Elementor plugin is enough.

= Does changing the preview width change my site's breakpoints? =

No. Preview widths only resize the editor preview.

= Can I hide a widget on one specific phone model only? =

No. Hiding follows Elementor's breakpoints, so it applies to every screen in that group. Phone and tablet models are used only to set the preview width.

= Why are the Show / Hide buttons disabled? =

Either no element is selected, or the selected element type does not have Elementor's "Hide On" settings. This includes Elementor's newer Atomic elements.

= How accurate are the device widths? =

They are portrait viewport widths intended for layout checks. They do not simulate a real device or browser, so please test important pages on real hardware.

= The panel is gone. How do I get it back? =

Look for the round button with a devices icon and click it, or press Alt+R (Option+R on Mac).

== Changelog ==

= 1.0.1 =
* Fixed: the device list now keeps the model you picked when other models have the same width.

= 1.0.0 =
* First release.

== Upgrade Notice ==

= 1.0.1 =
The device list keeps the model you picked.
