// @ts-nocheck
/*
 * Letter-shape builder taken from three.js r159 (ShapePath.toShapes).
 *
 * Newer three.js releases decide differently which contours of a glyph are holes. With the
 * font used for the neon labels in the alley scene that changes how the letters look in
 * wireframe, so the labels keep using the original builder.
 *
 * three.js is MIT licensed, Copyright (c) 2010-2023 three.js authors.
 * https://github.com/mrdoob/three.js/blob/r159/src/extras/core/ShapePath.js
 */
import { Shape, ShapePath, ShapeUtils } from "three";

function toShapes( isCCW ) {

	function toShapesNoHoles( inSubpaths ) {

		const shapes = [];

		for ( let i = 0, l = inSubpaths.length; i < l; i ++ ) {

			const tmpPath = inSubpaths[ i ];

			const tmpShape = new Shape();
			tmpShape.curves = tmpPath.curves;

			shapes.push( tmpShape );

		}

		return shapes;

	}

	function isPointInsidePolygon( inPt, inPolygon ) {

		const polyLen = inPolygon.length;

		// inPt on polygon contour => immediate success    or
		// toggling of inside/outside at every single! intersection point of an edge
		//  with the horizontal line through inPt, left of inPt
		//  not counting lowerY endpoints of edges and whole edges on that line
		let inside = false;
		for ( let p = polyLen - 1, q = 0; q < polyLen; p = q ++ ) {

			let edgeLowPt = inPolygon[ p ];
			let edgeHighPt = inPolygon[ q ];

			let edgeDx = edgeHighPt.x - edgeLowPt.x;
			let edgeDy = edgeHighPt.y - edgeLowPt.y;

			if ( Math.abs( edgeDy ) > Number.EPSILON ) {

				// not parallel
				if ( edgeDy < 0 ) {

					edgeLowPt = inPolygon[ q ]; edgeDx = - edgeDx;
					edgeHighPt = inPolygon[ p ]; edgeDy = - edgeDy;

				}

				if ( ( inPt.y < edgeLowPt.y ) || ( inPt.y > edgeHighPt.y ) ) 		continue;

				if ( inPt.y === edgeLowPt.y ) {

					if ( inPt.x === edgeLowPt.x )		return	true;		// inPt is on contour ?
					// continue;				// no intersection or edgeLowPt => doesn't count !!!

				} else {

					const perpEdge = edgeDy * ( inPt.x - edgeLowPt.x ) - edgeDx * ( inPt.y - edgeLowPt.y );
					if ( perpEdge === 0 )				return	true;		// inPt is on contour ?
					if ( perpEdge < 0 ) 				continue;
					inside = ! inside;		// true intersection left of inPt

				}

			} else {

				// parallel or collinear
				if ( inPt.y !== edgeLowPt.y ) 		continue;			// parallel
				// edge lies on the same horizontal line as inPt
				if ( ( ( edgeHighPt.x <= inPt.x ) && ( inPt.x <= edgeLowPt.x ) ) ||
					 ( ( edgeLowPt.x <= inPt.x ) && ( inPt.x <= edgeHighPt.x ) ) )		return	true;	// inPt: Point on contour !
				// continue;

			}

		}

		return	inside;

	}

	const isClockWise = ShapeUtils.isClockWise;

	const subPaths = this.subPaths;
	if ( subPaths.length === 0 ) return [];

	let solid, tmpPath, tmpShape;
	const shapes = [];

	if ( subPaths.length === 1 ) {

		tmpPath = subPaths[ 0 ];
		tmpShape = new Shape();
		tmpShape.curves = tmpPath.curves;
		shapes.push( tmpShape );
		return shapes;

	}

	let holesFirst = ! isClockWise( subPaths[ 0 ].getPoints() );
	holesFirst = isCCW ? ! holesFirst : holesFirst;

	// console.log("Holes first", holesFirst);

	const betterShapeHoles = [];
	const newShapes = [];
	let newShapeHoles = [];
	let mainIdx = 0;
	let tmpPoints;

	newShapes[ mainIdx ] = undefined;
	newShapeHoles[ mainIdx ] = [];

	for ( let i = 0, l = subPaths.length; i < l; i ++ ) {

		tmpPath = subPaths[ i ];
		tmpPoints = tmpPath.getPoints();
		solid = isClockWise( tmpPoints );
		solid = isCCW ? ! solid : solid;

		if ( solid ) {

			if ( ( ! holesFirst ) && ( newShapes[ mainIdx ] ) )	mainIdx ++;

			newShapes[ mainIdx ] = { s: new Shape(), p: tmpPoints };
			newShapes[ mainIdx ].s.curves = tmpPath.curves;

			if ( holesFirst )	mainIdx ++;
			newShapeHoles[ mainIdx ] = [];

			//console.log('cw', i);

		} else {

			newShapeHoles[ mainIdx ].push( { h: tmpPath, p: tmpPoints[ 0 ] } );

			//console.log('ccw', i);

		}

	}

	// only Holes? -> probably all Shapes with wrong orientation
	if ( ! newShapes[ 0 ] )	return	toShapesNoHoles( subPaths );


	if ( newShapes.length > 1 ) {

		let ambiguous = false;
		let toChange = 0;

		for ( let sIdx = 0, sLen = newShapes.length; sIdx < sLen; sIdx ++ ) {

			betterShapeHoles[ sIdx ] = [];

		}

		for ( let sIdx = 0, sLen = newShapes.length; sIdx < sLen; sIdx ++ ) {

			const sho = newShapeHoles[ sIdx ];

			for ( let hIdx = 0; hIdx < sho.length; hIdx ++ ) {

				const ho = sho[ hIdx ];
				let hole_unassigned = true;

				for ( let s2Idx = 0; s2Idx < newShapes.length; s2Idx ++ ) {

					if ( isPointInsidePolygon( ho.p, newShapes[ s2Idx ].p ) ) {

						if ( sIdx !== s2Idx )	toChange ++;

						if ( hole_unassigned ) {

							hole_unassigned = false;
							betterShapeHoles[ s2Idx ].push( ho );

						} else {

							ambiguous = true;

						}

					}

				}

				if ( hole_unassigned ) {

					betterShapeHoles[ sIdx ].push( ho );

				}

			}

		}

		if ( toChange > 0 && ambiguous === false ) {

			newShapeHoles = betterShapeHoles;

		}

	}

	let tmpHoles;

	for ( let i = 0, il = newShapes.length; i < il; i ++ ) {

		tmpShape = newShapes[ i ].s;
		shapes.push( tmpShape );
		tmpHoles = newShapeHoles[ i ];

		for ( let j = 0, jl = tmpHoles.length; j < jl; j ++ ) {

			tmpShape.holes.push( tmpHoles[ j ].h );

		}

	}


	return shapes;

}

// Text3D builds its geometry through ShapePath, so swapping the method is enough.
export function keepOriginalGlyphShapes() {

	ShapePath.prototype.toShapes = toShapes;

}

// A few letters of the label font (h, j, H, J and 2) come out with faces that have no area.
// The normals of those faces are (0, 0, 0); the shader cannot normalise that, the pixels turn
// into "not a number", and the bloom pass smears them into large black blocks that flicker.
// Giving those vertices a real normal keeps the letters looking the same without the flicker.
export function repairEmptyNormals( mesh ) {

	const normal = mesh && mesh.geometry && mesh.geometry.attributes.normal;

	if ( ! normal ) return;

	for ( let i = 0; i < normal.count; i ++ ) {

		if ( Math.abs( normal.getX( i ) ) + Math.abs( normal.getY( i ) ) + Math.abs( normal.getZ( i ) ) < 1e-6 ) {

			normal.setXYZ( i, 0, 0, 1 );

		}

	}

	normal.needsUpdate = true;

}
