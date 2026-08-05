import 'package:flutter/material.dart';
import 'package:park_spot/shared/widgets/shimmer_skeleton.dart';

class ListSkeleton extends StatelessWidget {
  final int itemCount;

  const ListSkeleton({super.key, this.itemCount = 4});

  @override
  Widget build(BuildContext context) {
    return ShimmerListSkeleton(itemCount: itemCount);
  }
}
